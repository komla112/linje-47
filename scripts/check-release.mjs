import assert from 'node:assert/strict';
import { getPagePaths, getPrimaryPagePaths, schema } from '../src/site.mjs';
import { articleHref, carHref } from '../public/core.js';
import { homeHeroImages } from '../public/view.js';
import { siteUrl } from '../src/seo.mjs';

const address=process.argv.slice(2).find(arg=>!arg.startsWith('--'));
const origin=new URL(address || 'http://127.0.0.1:4316');
const local=['127.0.0.1','localhost'].includes(origin.hostname);
const checkNoIndex=process.argv.includes('--expect-noindex') || origin.hostname.endsWith('.workers.dev');
if (!local && origin.protocol!=='https:') throw new Error('Bruk en HTTPS-adresse for prøvepubliseringen.');

const visit=path=>fetch(new URL(path,origin),{
  signal:AbortSignal.timeout(12000),
  redirect:'manual'
});
async function ok(path) {
  const response=await visit(path);
  assert.equal(response.status,200,path);
  return response;
}

const list=await ok('/api/v1/catalog.json');
const data=await list.json();
assert.equal(list.headers.get('access-control-allow-origin'),'*');
assert.ok(data.cars.length>0);
assert.ok(data.articles.every(article=>article.published));
assert.ok(data.offers.every(offer=>!offer.archived));
for (const car of data.cars) {
  assert.deepEqual(Object.keys(car).sort(),[...schema.$defs.car.required].sort(),car.id);
}
const routes=getPrimaryPagePaths();
const paths=getPagePaths(data);
const sitemap=await ok('/sitemap.xml');
const sitemapUrls=[...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
assert.deepEqual(sitemapUrls,paths.map(siteUrl),'XML-sidekartet må dekke hele den publiserte katalogen.');
assert.equal(new Set(sitemapUrls).size,paths.length,'XML-sidekartet inneholder duplikater.');

const sidekart=await (await ok('/sidekart/')).text();
const linkPaths=html=>[...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map(match=>match[1].replaceAll('&amp;','&'));
const mapLinks=new Set(linkPaths(sidekart));
for (const path of paths) assert.ok(mapLinks.has(path),'HTML-sidekartet mangler '+path);

const knownLinks=new Set([...paths,'/lagret/','/api/v1/catalog.json','/api/v1/schema.json']);
const sample=[carHref(data.cars[0].id),...data.articles.slice(0,1).map(article=>articleHref(article.id))];
const auditPaths=process.argv.includes('--all-pages') ? paths : [...routes,...sample];
for (const path of auditPaths) {
  const response=await ok(path);
  const html=path==='/sidekart/' ? sidekart : await response.text();
  assert.match(html,/<html lang="nb">/,path);
  assert.match(html,/<title>[^<]+<\/title>/,path);
  assert.match(html,/<meta name="description" content="[^"]+">/,path);
  assert.ok(html.includes(`<link rel="canonical" href="${siteUrl(path)}">`),'Feil kanonisk adresse på '+path);
  if (checkNoIndex) assert.equal(response.headers.get('x-robots-tag'),'noindex',path);
  else assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '',/\bnoindex\b/i,path);
  assert.doesNotMatch(html,/<meta name="robots" content="[^"]*noindex/i,path);
  assert.doesNotMatch(html,/<link[^>]+rel="manifest"|href="\/app\/"|src="\/pwa\.js"/,path);
  const ids=new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match=>match[1]));
  for (const link of linkPaths(html)) {
    if (link.startsWith('#') && link.length>1) {
      assert.ok(ids.has(decodeURIComponent(link.slice(1))),path+' mangler lenkemålet '+link);
    }
    if (link.startsWith('/') && !link.startsWith('//')) {
      assert.ok(knownLinks.has(new URL(link,origin).pathname),path+' har en ukjent intern lenke: '+link);
    }
  }
}

const filtered=await ok('/biler/?q=elroq');
assert.match(await filtered.text(),/<meta name="robots" content="noindex, follow">/);
const saved=await (await ok('/lagret/')).text();
assert.match(saved,/<meta name="robots" content="noindex, follow">/);
assert.match(saved,/id="saved-grid"/);
assert.match(await (await ok('/nyheter/')).text(),/<script type="module" src="\/news-page\.js">/);
for (const path of Object.values(homeHeroImages)) {
  assert.match((await ok(path)).headers.get('content-type') ?? '',/^image\/webp\b/,path);
}

for (const path of ['/app/','/manifest.webmanifest','/pwa.js','/frakoblet.html']) {
  assert.equal((await visit(path)).status,404,path);
}
const serviceWorker=await (await ok('/sw.js')).text();
assert.match(serviceWorker,/self\.registration\.unregister\(\)/);
assert.doesNotMatch(serviceWorker,/respondWith\s*\(/);
await Promise.all(['/finance-app.js','/guide-page.js','/home-page.js','/news-page.js','/site-navigation.js','/catalog-version.js','/palette.css','/publisher-logo.png'].map(ok));

const studio=await visit('/studio/');
const studioApi=await visit('/studio/api/draft');
const hiddenStudio=await visit('/_studio/index.html');
const privateStatus=local?[302,303,401,403,404,503]:[302,303,401,403,404];
assert.ok(privateStatus.includes(studio.status),'Redaktørside: '+studio.status);
assert.ok(privateStatus.includes(studioApi.status),'Redaktør-API: '+studioApi.status);
assert.ok([401,403,404].includes(hiddenStudio.status),'Redaktørfiler: '+hiddenStudio.status);
console.log('Publiseringskontroll bestått for '+origin.origin+'.');
console.log(paths.length+' offentlige adresser i begge sidekart, '+auditPaths.length+' sider med kontrollerte lenker og metadata, katalog, nettressurser og stengt redaktørtilgang.');
if (studio.status===503) console.log('Lokal kontroll: Access må konfigureres før en prøvepublisering.');
