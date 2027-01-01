import { accessConfigured, hasAccess } from './access.mjs';
import { availableImages, cloudPhotoPattern, loadEditor, loadLive, updateEditor } from './catalog-store.mjs';
import { errorPage, publicCatalog, renderPage, schema, sitemapXml } from '../src/site.mjs';
import { robotsTxt, siteOrigin } from '../src/seo.mjs';
import { validateCatalog } from '../src/catalog.mjs';
import { approvedStaticMedia, imagePaths, mediaPermissions } from '../src/media.mjs';
import { mobileCatalog } from '../src/mobile-catalog.mjs';

const noStore = {'Cache-Control':'no-store'};
const publicData = {'Access-Control-Allow-Origin':'*','Cache-Control':'no-cache'};
const responseHeaders = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'};
const html = (text,status=200,headers={}) => new Response(text,{status,headers:{...responseHeaders,...headers,'Content-Type':'text/html; charset=utf-8'}});
const json = (value,status=200,headers=noStore) => Response.json(value,{status,headers:{...responseHeaders,...headers}});
const appId = 'no.bilkjopsguide.app';
const siteHost = new URL(siteOrigin).hostname;
// One D1 row can hold both the draft and live catalog and must fit within 2 MB.
const catalogRequestLimit = 4 * 1024 * 1024;

function appAssociation(request, env, apple) {
  const team = env.BILGUIDE_APPLE_TEAM_ID;
  const fingerprints = String(env.BILGUIDE_PLAY_CERT_SHA256 ?? '').split(',')
    .map(value=>value.trim().toUpperCase()).filter(value=>/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value));
  const body = apple ? /^[A-Z0-9]{10}$/.test(team ?? '') && {
    applinks:{details:[{appIDs:[team+'.'+appId],components:[{'/':'/biler/*'},{'/':'/sammenlign/'}]}]}
  } : fingerprints.length && [{
    relation:['delegate_permission/common.handle_all_urls'],
    target:{namespace:'android_app',package_name:appId,sha256_cert_fingerprints:[...new Set(fingerprints)]}
  }];
  const headers = {...responseHeaders,'Content-Type':'application/json','Cache-Control':'public, max-age=300'};
  if (!body) return new Response(null,{status:404,headers:{...headers,...noStore}});
  return new Response(request.method==='HEAD' ? null : JSON.stringify(body),{headers});
}

async function catalogResponse(request, data) {
  const body = JSON.stringify(data);
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body));
  const etag = '"' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,'0')).join('') + '"';
  const headers = {...responseHeaders,...publicData,ETag:etag,'Content-Type':'application/json; charset=utf-8',
    'X-Bilguide-Catalog-Published':data.publishedAt};
  const tags = request.headers.get('If-None-Match')?.split(',').map(tag=>tag.trim().replace(/^W\//,''));
  if (tags?.includes(etag) || tags?.includes('*')) return new Response(null,{status:304,headers});
  return new Response(request.method==='HEAD' ? null : body,{headers});
}

async function readLimited(request,limit) {
  if (Number(request.headers.get('content-length')) > limit) throw Object.assign(new Error('Filen er for stor.'),{status:413});
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const parts = [];
  let length = 0;
  while (true) {
    const {done,value} = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      throw Object.assign(new Error('Filen er for stor.'),{status:413});
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) { bytes.set(part,offset); offset += part.byteLength; }
  return bytes;
}

const imageTypes = {
  'image/jpeg': ['jpg', data=>data[0]===255 && data[1]===216 && data[2]===255],
  'image/png': ['png', data=>[137,80,78,71,13,10,26,10].every((byte,index)=>data[index]===byte)],
  'image/webp': ['webp', data=>String.fromCharCode(...data.slice(0,4))==='RIFF' && String.fromCharCode(...data.slice(8,12))==='WEBP']
};

async function upload(request,db) {
  const type = request.headers.get('content-type');
  const permission = request.headers.get('x-bilguide-image-permission');
  if (!mediaPermissions.includes(permission)) return json({message:'Velg hvilket grunnlag du har for å publisere bildet.'},422);
  let reference;
  try { reference=decodeURIComponent(request.headers.get('x-bilguide-image-reference') || '').trim(); }
  catch { return json({message:'Referansen for publiseringsrett er ugyldig.'},422); }
  if (reference.length>300 || permission!=='Eget bilde' && !reference) {
    return json({message:'Oppgi en kort referanse til lisensen eller tillatelsen.'},422);
  }
  if (!Object.hasOwn(imageTypes,type)) return json({message:'Bruk JPEG, PNG eller WebP.'},415);
  const image = await readLimited(request,1_250_000);
  const [extension,valid] = imageTypes[type];
  if (image.length < 12 || !valid(image)) return json({message:'Bildet samsvarer ikke med valgt filformat.'},422);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',image));
  const id = Array.from(digest.slice(0,12),byte=>byte.toString(16).padStart(2,'0')).join('');
  const path = '/media/opplastet-'+id+'.'+extension;
  await db.prepare('INSERT INTO guide_images (path,content_type,data,created_at,permission,permission_reference) VALUES (?,?,?,?,?,?) '+
    'ON CONFLICT(path) DO UPDATE SET permission=excluded.permission, permission_reference=excluded.permission_reference WHERE guide_images.permission IS NULL')
    .bind(path,type,image,new Date().toISOString(),permission,reference || null).run();
  return json({path},201);
}

async function uploadedImage(db,path,admin=false) {
  if (!admin && !imagePaths(await loadLive(db)).includes(path)) return new Response(null,{status:404,headers:noStore});
  const row = await db.prepare('SELECT content_type,data FROM guide_images WHERE path = ?').bind(path).first();
  if (!row) return new Response(null,{status:404,headers:noStore});
  const data = row.data instanceof ArrayBuffer ? row.data : new Uint8Array(row.data);
  return new Response(data,{headers:{
    ...responseHeaders,
    'Content-Type':row.content_type,
    'Cache-Control':admin?'no-store':'public, max-age=3600'
  }});
}

function fromAssets(request,assets,path) {
  return assets.fetch(new URL(path,request.url));
}

async function studio(request,url,env,authorize) {
  const path = url.pathname;
  const api = path.startsWith('/studio/api/');
  if (!env.DB) return new Response(null,{status:404,headers:noStore});
  if (!accessConfigured(env)) {
    return api ? json({message:'Redigering krever D1 og Cloudflare Access.'},503)
      : html('<h1>Redigering krever D1 og Cloudflare Access</h1><p>Se prosjektets README for oppsett av redaktørtilgang.</p>',503,noStore);
  }
  if (!await authorize(request,env)) {
    return api ? json({message:'Redigering krever innlogging gjennom Cloudflare Access.'},401)
      : html('<h1>Redaktørtilgang kreves</h1><p>Åpne redigeringspanelet via domenet der Cloudflare Access er konfigurert.</p>',401,noStore);
  }
  if (request.method==='POST') {
    if (request.headers.get('origin')!==url.origin) return json({message:'Bruk redigeringspanelet på samme domene.'},403);
    if (path==='/studio/api/image') return upload(request,env.DB);
    if (path!=='/studio/api/draft' && path!=='/studio/api/publish') return json({message:'Ukjent adresse.'},404);
    if (!request.headers.get('content-type')?.startsWith('application/json')) return json({message:'Forventet JSON.'},415);
    const bytes = await readLimited(request,catalogRequestLimit);
    let body;
    try { body=JSON.parse(new TextDecoder().decode(bytes)); }
    catch { return json({message:'Ugyldig JSON.'},400); }
    const data = body?.data;
    const media = await availableImages(env.DB,data);
    const errors = validateCatalog(data,path=>media.has(path));
    if (errors.length) return json({message:errors.slice(0,9).join('\n')},422);
    const state = await updateEditor(env.DB,body.revision,data,path==='/studio/api/publish');
    return state ? json({...state,hosting:'cloudflare',imageLimit:1_250_000})
      : json({message:'Innholdet ble endret i en annen fane. Oppdater siden før du lagrer.'},409);
  }
  if (request.method!=='GET' && request.method!=='HEAD') return json({message:'Metoden støttes ikke.'},405);
  if (path==='/studio/api/draft') return json({...await loadEditor(env.DB),hosting:'cloudflare',imageLimit:1_250_000});
  const photo = path.slice('/studio'.length);
  if (cloudPhotoPattern.test(photo)) return uploadedImage(env.DB,photo,true);
  if (approvedStaticMedia.has(photo)) return fromAssets(request,env.ASSETS,photo);
  const file = {
    '/studio/':'index.html',
    '/studio/studio.js':'studio.js',
    '/studio/studio.css':'studio.css'
  }[path];
  if (!file) return new Response(null,{status:404,headers:noStore});
  const result = await fromAssets(request,env.ASSETS,'/_studio/'+file);
  const headers = new Headers(result.headers);
  headers.set('Cache-Control','no-store');
  headers.set('X-Robots-Tag','noindex');
  headers.set('X-Content-Type-Options','nosniff');
  return new Response(request.method==='HEAD'?null:result.body,{status:result.status,headers});
}

export function createWorker(authorize=hasAccess) {
  return {
    async fetch(request,env) {
      const url = new URL(request.url);
      const path = url.pathname;
      const indexable=env.SITE_INDEXABLE!=='false' && !url.hostname.endsWith('.workers.dev');
      try {
        if (path==='/studio' && request.method==='GET') return Response.redirect(new URL('/studio/',url),308);
        if (path.startsWith('/studio/')) return await studio(request,url,env,authorize);
        if (path==='/_studio' || path.startsWith('/_studio/')) return new Response(null,{status:404});
        if (!['GET','HEAD'].includes(request.method)) return json({message:'Metoden støttes ikke.'},405);
        if (indexable && (url.hostname==='www.'+siteHost || url.hostname===siteHost && url.protocol!=='https:')) {
          const target = new URL(siteOrigin);
          target.pathname = path;
          target.search = url.search;
          return Response.redirect(target,308);
        }
        if (path==='/.well-known/apple-app-site-association') return appAssociation(request,env,true);
        if (path==='/.well-known/assetlinks.json') return appAssociation(request,env,false);
        if (cloudPhotoPattern.test(path)) {
          return env.DB ? await uploadedImage(env.DB,path) : new Response(null,{status:404,headers:noStore});
        }
        if (path==='/api/v1/catalog.json' || path==='/api/v1/mobile.json') {
          const published = publicCatalog(await loadLive(env.DB));
          return await catalogResponse(request,path.endsWith('/mobile.json') ? mobileCatalog(published) : published);
        }
        if (path==='/api/v1/schema.json') return json(schema,200,publicData);
        if (path.startsWith('/api/')) return json({message:'Ukjent adresse.'},404);
        if (path==='/sitemap.xml') return new Response(request.method==='HEAD' ? null : sitemapXml(await loadLive(env.DB)),
          {headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-cache'}});
        if (path==='/robots.txt') return new Response(request.method==='HEAD' ? null : robotsTxt(indexable),
          {headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-cache'}});
        const pagePath = path.replace(/\/index\.html$/,'/');
        if (pagePath.includes('.') && pagePath!=='/404.html') return await env.ASSETS.fetch(request);
        const data = await loadLive(env.DB);
        const canonical = pagePath.endsWith('/') ? pagePath : pagePath+'/';
        const page = renderPage(canonical,data,{query:url.searchParams});
        if (page && canonical!==path) { url.pathname=canonical; return Response.redirect(url,308); }
        const headers={'Cache-Control':'no-cache'};
        if (!indexable || !page) headers['X-Robots-Tag']='noindex';
        return html(request.method==='HEAD'?null:page || errorPage(),page?200:404,headers);
      } catch(error) {
        if (error.status) return json({message:error.message},error.status);
        console.error('Bilkjøpsguiden:',error.message);
        return path.includes('/api/') ? json({message:'Dataene er midlertidig utilgjengelige.'},503)
          : html('<h1>Bilkjøpsguiden er midlertidig utilgjengelig</h1><p>Prøv igjen om litt.</p>',503,noStore);
      }
    }
  };
}

export default createWorker();
