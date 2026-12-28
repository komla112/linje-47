const cachePrefix = 'bilguide-pwa-';
const release = '__BILGUIDE_CACHE_VERSION__';
const shell = cachePrefix+release+'-shell';
const pages = cachePrefix+release+'-pages';
const media = cachePrefix+release+'-media';
const catalogPath = '/api/v1/catalog.json';
const offlinePath = '/frakoblet.html';

const shellFiles = [offlinePath,'/style.css','/palette.css','/logo.svg','/app.js','/pwa.js','/core.js','/specs.js','/winter.js','/view.js',
  '/purchase.js','/purchase-view.js','/purchase-app.js','/finance-app.js','/journey-backup.js','/manifest.webmanifest','/icons/app-192.png',
  '/icons/app-512.png','/icons/app-mask-512.png'];
const warmPages = ['/','/biler/','/bilvelger/','/eierkostnad/','/sammenlign/','/vintertest/','/finansiering/',catalogPath];
const knownPage = /^\/(?:(?:app|biler|bilvelger|sammenlign|vintertest|eierkostnad|finansiering|nyheter|kampanjer|kjopsguide|om|personvern)\/|(?:biler|nyheter)\/[a-z0-9-]+\/)?$/;

self.addEventListener('install',event=>event.waitUntil((async()=>{
  const assets=await caches.open(shell);
  await assets.addAll(shellFiles);
  const data=await caches.open(pages);
  await Promise.allSettled(warmPages.map(path=>data.add(path)));
  // Activate only after the replacement scripts are available offline.
  await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keep=new Set([shell,pages,media]);
  const existing=await caches.keys();
  await Promise.all(existing.filter(name=>name.startsWith(cachePrefix) && !keep.has(name)).map(name=>caches.delete(name)));
  await self.clients.claim();
})()));

async function remember(cache,request,response,limit) {
  if (!response.ok || response.redirected || response.headers.get('cache-control')?.includes('no-store')) return;
  try {
    await cache.put(request,response.clone());
    const keys=await cache.keys();
    for (const key of keys.slice(0,Math.max(0,keys.length-limit))) await cache.delete(key);
  } catch { /* The network result is still returned when storage is full. */ }
}

async function networkFirst(request,url) {
  const cache=await caches.open(pages);
  try {
    const response=await fetch(request,{signal:AbortSignal.timeout(6000)});
    const catalog = url.pathname===catalogPath;
    const cached = catalog || response.status>=500 ? await cache.match(request) : null;
    if (response.status>=500 && cached) throw new Error('Tjenesten er midlertidig utilgjengelig.');
    if (catalog && cached && response.ok) {
      const [candidate,current] = await Promise.all([catalogTime(response),catalogTime(cached)]);
      if (!Number.isFinite(candidate) || candidate<current) {
        const headers = new Headers(cached.headers);
        headers.set('X-Bilguide-Retained','1');
        return new Response(cached.body,{status:cached.status,headers});
      }
    }
    await remember(cache,request,response,45);
    return response;
  } catch {
    const cached=await cache.match(request) || (request.mode==='navigate' ? await cache.match(url.pathname) : null);
    if (cached && url.pathname===catalogPath) {
      const headers=new Headers(cached.headers);
      headers.set('x-bilguide-offline','1');
      return new Response(cached.body,{status:cached.status,headers});
    }
    return cached || (request.mode==='navigate' ? await caches.match(offlinePath) : null) || Response.error();
  }
}

async function catalogTime(response) {
  const stamp = response.headers.get('X-Bilguide-Catalog-Published');
  if (stamp) return Date.parse(stamp);
  try {
    const {publishedAt,updated} = await response.clone().json();
    return Date.parse(publishedAt ?? updated);
  } catch { return NaN; }
}

async function shellNetwork(request) {
  const cache=await caches.open(shell);
  try {
    const response=await fetch(request,{signal:AbortSignal.timeout(6000)});
    if (response.status>=500) return await cache.match(request) || response;
    await remember(cache,request,response,shellFiles.length);
    return response;
  } catch {
    return await cache.match(request) || Response.error();
  }
}

async function mediaFirst(request) {
  const cache=await caches.open(media);
  const cached=await cache.match(request);
  if (cached) return cached;
  const response=await fetch(request);
  await remember(cache,request,response,65);
  return response;
}

self.addEventListener('fetch',event=>{
  const {request}=event;
  if (request.method!=='GET') return;
  const url=new URL(request.url);
  if (url.origin!==self.location.origin) return;
  if (url.pathname===catalogPath || request.mode==='navigate' && knownPage.test(url.pathname)) {
    event.respondWith(networkFirst(request,url));
  } else if (shellFiles.includes(url.pathname)) {
    event.respondWith(shellNetwork(request));
  } else if (/^\/media\/[a-z0-9-]+\.(?:png|webp|jpe?g|avif)$/.test(url.pathname)) {
    event.respondWith(mediaFirst(request));
  }
});
