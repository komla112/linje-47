import assert from 'node:assert/strict';
import { schema } from '../src/site.mjs';
import { carHref } from '../public/core.js';

const origin=new URL(process.argv[2] || 'http://127.0.0.1:4316');
const local=['127.0.0.1','localhost'].includes(origin.hostname);
const checkNoIndex=process.argv.includes('--expect-noindex');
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

const routes=['/','/biler/?q=elroq','/bilvelger/','/vintertest/','/kampanjer/','/nyheter/','/sammenlign/','/eierkostnad/','/finansiering/','/app/','/personvern/','/kontakt/'];
await Promise.all(routes.map(async path=>{
  const response=await ok(path);
  assert.match(await response.text(),/<html lang="nb">/,path);
  if (checkNoIndex) assert.equal(response.headers.get('x-robots-tag'),'noindex',path);
}));

const list=await ok('/api/v1/catalog.json');
const data=await list.json();
assert.equal(list.headers.get('access-control-allow-origin'),'*');
assert.ok(data.cars.length>0);
assert.ok(data.articles.every(article=>article.published));
assert.ok(data.offers.every(offer=>!offer.archived));
for (const car of data.cars) {
  assert.deepEqual(Object.keys(car).sort(),[...schema.$defs.car.required].sort(),car.id);
}
const firstCar=carHref(data.cars[0].id);
const sitemap=await ok('/sitemap.xml');
assert.ok((await sitemap.text()).includes(new URL(firstCar,origin).href));
await ok(firstCar);

const manifest=await (await ok('/manifest.webmanifest')).json();
assert.equal(manifest.display,'standalone');
await Promise.all(manifest.icons.map(icon=>ok(icon.src)));
const serviceWorker=await (await ok('/sw.js')).text();
assert.doesNotMatch(serviceWorker,/__BILGUIDE_CACHE_VERSION__/);
assert.match(serviceWorker,/\/finance-app\.js/);
await ok('/finance-app.js');

const studio=await visit('/studio/');
const studioApi=await visit('/studio/api/draft');
const hiddenStudio=await visit('/_studio/index.html');
const privateStatus=local?[302,303,401,403,404,503]:[302,303,401,403,404];
assert.ok(privateStatus.includes(studio.status),'Redaktørside: '+studio.status);
assert.ok(privateStatus.includes(studioApi.status),'Redaktør-API: '+studioApi.status);
assert.ok([401,403,404].includes(hiddenStudio.status),'Redaktørfiler: '+hiddenStudio.status);
console.log('Publiseringskontroll bestått for '+origin.origin+'.');
console.log(data.cars.length+' varianter, '+routes.length+' hovedsider, katalog, appfiler og stengt redaktørtilgang.');
if (studio.status===503) console.log('Lokal kontroll: Access må konfigureres før en prøvepublisering.');
