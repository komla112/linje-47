import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { approvedStaticMedia } from '../src/media.mjs';
import { createWorker } from '../cloudflare/worker.mjs';
import { loadEditor } from '../cloudflare/catalog-store.mjs';
import { hasAccess } from '../cloudflare/access.mjs';

const origin='https://bilkjopsguide.example';
const team='bilguide-test';
const audience='catalog-access';
const issuer='https://'+team+'.cloudflareaccess.com';
const alg={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile(new URL('../migrations/0001_catalog.sql',import.meta.url),'utf8'));
sqlite.exec(await readFile(new URL('../migrations/0002_image_permission.sql',import.meta.url),'utf8'));

const DB = {
  prepare(sql) {
    const statement = sqlite.prepare(sql);
    function adapt(args) {
      return {
        bind(...values) { return adapt(values); },
        async first() { return statement.get(...args) || null; },
        async all() { return {results:statement.all(...args)}; },
        async run() { return {meta:{changes:statement.run(...args).changes}}; }
      };
    }
    return adapt([]);
  }
};

const signing = await crypto.subtle.generateKey({...alg,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['sign','verify']);
const publicKey = {...await crypto.subtle.exportKey('jwk',signing.publicKey),kid:'test-key'};
const getKeys = async url => {
  assert.equal(url,issuer+'/cdn-cgi/access/certs');
  return Response.json({keys:[publicKey]});
};

const now=Math.floor(Date.now()/1000);
const claim = {aud:[audience],iss:issuer,exp:now+300,nbf:now-60,sub:'redaktor'};
async function token(value = claim) {
  const segment = item=>Buffer.from(JSON.stringify(item)).toString('base64url');
  const payload=segment({alg:'RS256',kid:'test-key'})+'.'+segment(value);
  const signature=await crypto.subtle.sign(alg.name,signing.privateKey,new TextEncoder().encode(payload));
  return payload+'.'+Buffer.from(signature).toString('base64url');
}
const editorToken = await token();
const worker = createWorker((request, env)=>hasAccess(request,env,getKeys));
test('app links are served directly with release identity and fall back when unconfigured', async ()=>{
  const apple = new URL('/.well-known/apple-app-site-association',origin);
  const android = new URL('/.well-known/assetlinks.json',origin);
  const cert = Array(32).fill('AB').join(':');
  const env = {BILGUIDE_APPLE_TEAM_ID:'ABCDEFGHIJ',BILGUIDE_PLAY_CERT_SHA256:cert+','+cert+',invalid'};
  const [ios,play,absent,head] = await Promise.all([
    worker.fetch(new Request(apple),env),worker.fetch(new Request(android),env),
    worker.fetch(new Request(android),{}),worker.fetch(new Request(apple,{method:'HEAD'}),env)
  ]);
  assert.equal(ios.status,200);
  assert.equal(ios.headers.get('content-type'),'application/json');
  assert.deepEqual((await ios.json()).applinks.details[0].appIDs,['ABCDEFGHIJ.no.bilkjopsguide.app']);
  assert.deepEqual((await play.json())[0].target.sha256_cert_fingerprints,[cert]);
  assert.equal(absent.status,404);
  assert.equal(await head.text(),'');
});
const ASSETS = {
  async fetch(request) {
    const url = new URL(typeof request === 'string' ? request : request.url || request.href);
    if (url.pathname==='/_studio/index.html') return new Response('Studio fil');
    return new Response(null,{status:404});
  }
};
const env={DB,ASSETS,ACCESS_TEAM:team,ACCESS_AUDIENCE:audience};
const visit = (path, options={}) => worker.fetch(new Request(origin+path,options),env);
const signIn = (value=editorToken) => ({'cf-access-jwt-assertion':value});
const change = (path,value,headers={}) => visit(path,{
  method:'POST',
  headers:{...signIn(),origin,'content-type':'application/json',...headers},
  body:JSON.stringify(value)
});

test('the editor reads existing JSON snapshots and D1 byte arrays', async()=>{
  const data = {version:1,cars:[],offers:[],articles:[]};
  const json = JSON.stringify(data);
  const compressed = new Response(json).body.pipeThrough(new CompressionStream('gzip'));
  const bytes = Array.from(new Uint8Array(await new Response(compressed).arrayBuffer()));
  for (const live_catalog of [json,bytes]) {
    const db = {prepare:()=>({first:async()=>({live_catalog,revision:'existing'})})};
    assert.deepEqual((await loadEditor(db)).data,data);
  }
});

test('Worker serves catalog search, normal routes and API with no admin exposure',async()=>{
  const landing=await visit('/');
  assert.equal(landing.status,200);
  assert.match(await landing.text(),/Finn din<br>neste nybil/);
  const lookup=await visit('/biler/?q=mg4&price=220000');
  const markup=await lookup.text();
  assert.match(markup,/1 modell/);
  assert.match(markup,/MG4 Urban/);
  assert.doesNotMatch(markup,/Škoda Elroq/);
  const redirect=await visit('/kjopsguide?q=bil');
  assert.equal(redirect.status,308);
  assert.equal(redirect.headers.get('location'),origin+'/kjopsguide/?q=bil');
  const map=await visit('/sitemap.xml');
  assert.match(await map.text(),/nyheter/);
  const catalog=await visit('/api/v1/catalog.json');
  assert.equal(catalog.headers.get('access-control-allow-origin'),'*');
  const listing=await catalog.json();
  assert.ok(listing.cars.some(car=>car.serviceMonths===24));
  // Nye modeller uten godkjent illustrasjon skal fungere uten bildefil.
  const pictured = new Map();
  const withoutImage = new Set();
  for (const car of listing.cars) {
    const model = car.brand+' '+car.model;
    if (car.image === null) {
      withoutImage.add(model);
      continue;
    }
    assert.ok(approvedStaticMedia.has(car.image), 'Missing approved image for '+car.id);
    if (pictured.has(car.image)) assert.equal(pictured.get(car.image),model);
    pictured.set(car.image,model);
  }
  assert.ok(pictured.size >= 116);
  for (const model of pictured.values()) assert.ok(!withoutImage.has(model),model);
  for (const path of approvedStaticMedia) {
    if (path.startsWith('/media/modell-')) assert.ok(pictured.has(path),path);
  }
  assert.match(markup,/src="\/media\/modell-mg-mg4-urban.webp"/);
  assert.equal(listing.articles.find(article=>article.id==='kampanjerente-eller-rabatt').image,'/media/fjord.webp');
  assert.doesNotMatch(markup,/\/media\/car-\d+\.webp/);
  assert.equal((await visit('/_studio/index.html')).status,404);
  assert.equal((await visit('/studio/')).status,401);
  assert.equal(await (await visit('/studio/',{headers:signIn()})).text(),'Studio fil');
  const stagingEnv={...env,SITE_INDEXABLE:'false'};
  const staging=await worker.fetch(new Request(origin+'/'),stagingEnv);
  assert.equal(staging.headers.get('x-robots-tag'),'noindex');
  const stagingRobots=await worker.fetch(new Request(origin+'/robots.txt'),stagingEnv);
  assert.match(await stagingRobots.text(),/Disallow: \/\n/);
});

test('public deployment serves the seed catalog with no database binding',async()=>{
  const publicEnv={ASSETS:env.ASSETS,SITE_INDEXABLE:'true'};
  const request=path=>worker.fetch(new Request(origin+path),publicEnv);
  assert.equal((await request('/')).status,200);
  const result=await request('/api/v1/catalog.json');
  assert.equal(result.status,200);
  const listing=await result.json();
  assert.ok(listing.cars.length>0);
  assert.equal((await request('/studio/')).status,404);
  assert.equal((await request('/studio/api/draft')).status,404);
  assert.equal((await request('/media/opplastet-1234567890abcdef12345678.png')).status,404);
});

test('Worker validates Access issuer, audience, expiry and token signature',async()=>{
  assert.equal((await visit('/studio/api/draft',{headers:signIn(await token({...claim,exp:now-5}))})).status,401);
  assert.equal((await visit('/studio/api/draft',{headers:signIn(await token({...claim,aud:['another-app']}))})).status,401);
  assert.equal((await visit('/studio/api/draft',{headers:signIn(await token({...claim,iss:'https://another.cloudflareaccess.com'}))})).status,401);
  const pieces=editorToken.split('.');
  pieces[2]=(pieces[2][0]==='A'?'B':'A')+pieces[2].slice(1);
  assert.equal((await visit('/studio/api/draft',{headers:signIn(pieces.join('.'))})).status,401);
});

test('Cloudflare editor persists changes, protects unfinished media and publishes with a fresh revision',async()=>{
  const open=await visit('/studio/api/draft',{headers:signIn()});
  assert.equal(open.status,200);
  const initial=await open.json();
  const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mNgAAAAAgABSK+kcQAAAABJRU5ErkJggg==','base64');
  const imageRequest = (permission={})=>({method:'POST',headers:{...signIn(),origin,'content-type':'image/png',...permission},body:picture});
  assert.equal((await visit('/studio/api/image',imageRequest())).status,422);
  assert.equal((await visit('/studio/api/image',imageRequest({'x-bilguide-image-permission':'Lisensiert bilde'}))).status,422);
  const upload=await visit('/studio/api/image',imageRequest({'x-bilguide-image-permission':'Eget bilde'}));
  assert.equal(upload.status,201);
  const {path:image}=await upload.json();
  assert.equal((await visit(image)).status,404);
  assert.equal((await visit('/studio'+image)).status,401);
  assert.equal((await visit('/studio'+image,{headers:signIn()})).status,200);
  const draft=structuredClone(initial.data);
  const article={...draft.articles[0],id:'cloudflare-testnyhet',title:'Nyhet publisert på Cloudflare',image,published:true};
  draft.articles.push(article);
  assert.equal((await change('/studio/api/draft',{revision:initial.revision,data:draft},{origin:'https://other.example'})).status,403);
  const save=await change('/studio/api/draft',{revision:initial.revision,data:draft});
  assert.equal(save.status,200);
  const saved=await save.json();
  assert.equal(saved.draft,true);
  assert.equal((await visit('/nyheter/cloudflare-testnyhet/')).status,404);
  assert.equal((await visit(image)).status,404);
  assert.equal((await change('/studio/api/publish',{revision:initial.revision,data:draft})).status,409);
  const publish=await change('/studio/api/publish',{revision:saved.revision,data:draft});
  assert.equal(publish.status,200);
  assert.equal((await publish.json()).draft,false);
  const publicArticle=await visit('/nyheter/cloudflare-testnyhet/');
  assert.equal(publicArticle.status,200);
  assert.match(await publicArticle.text(),/Nyhet publisert på Cloudflare/);
  assert.deepEqual(Buffer.from(await (await visit(image)).arrayBuffer()),picture);
  const list=await (await visit('/api/v1/catalog.json')).json();
  assert.ok(list.articles.some(item=>item.id===article.id));
  sqlite.prepare('UPDATE guide_images SET permission=NULL WHERE path=?').run(image);
  assert.equal((await visit(image)).status,404);
  assert.doesNotMatch(await (await visit('/nyheter/cloudflare-testnyhet/')).text(),new RegExp(image));
  assert.equal((await (await visit('/api/v1/catalog.json')).json()).articles.find(item=>item.id===article.id).image,null);
  assert.equal((await visit('/studio'+image,{headers:signIn()})).status,200);
  assert.equal((await visit('/studio/api/image',imageRequest({'x-bilguide-image-permission':'Eget bilde'}))).status,201);
  assert.equal((await visit(image)).status,200);
});
