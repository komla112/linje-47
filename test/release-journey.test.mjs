import test from 'node:test';
import assert from 'node:assert/strict';
import { readCatalog, publicCatalog } from '../build.mjs';
import { createWorker } from '../cloudflare/worker.mjs';
import { mobileCatalog } from '../src/mobile-catalog.mjs';
import { newerCatalog } from '../public/catalog-version.js';
import { comparisonFacts, findCars, marketPrice, priceStatus } from '../public/core.js';
import { createBackup, mergeBackup, parseBackup } from '../public/journey-backup.js';
import { validCatalog } from '../mobile/web/logic.js';

test('both feeds use the same publication and exact variants and honor conditional requests',async()=>{
  const worker = createWorker();
  const request = (path,options) => worker.fetch(new Request('https://guide.example/api/v1/'+path+'.json',options),{});
  const desktop = await (await request('catalog')).json();
  const response = await request('mobile');
  const mobile = await response.json();
  assert.ok(validCatalog(mobile));
  assert.deepEqual(mobile,mobileCatalog(desktop));
  assert.deepEqual(mobile.cars.map(car=>car.id),desktop.cars.map(car=>car.id));
  assert.equal(mobile.publishedAt,desktop.publishedAt);
  assert.equal(mobile.publishedAt,publicCatalog(await readCatalog()).publishedAt);
  const etag = response.headers.get('ETag');
  assert.ok(etag);
  const conditional = await request('mobile',{headers:{'If-None-Match':'W/'+etag}});
  assert.equal(conditional.status,304);
  assert.equal(conditional.headers.get('Access-Control-Allow-Origin'),'*');
  assert.equal((await request('mobile',{method:'HEAD'})).body,null);
  const morning = {updated:'2026-12-27',publishedAt:'2026-12-27T10:00:00.000Z'};
  const evening = {...morning,publishedAt:'2026-12-27T17:00:00.000Z'};
  assert.equal(newerCatalog(evening,morning),true);
  assert.equal(newerCatalog(morning,evening),false);
  assert.equal(newerCatalog({updated:evening.updated},evening),false);
  assert.equal(newerCatalog(evening,evening),false);
});

test('only recent confirmed variant prices qualify for a confirmed budget match',()=>{
  const fresh = {id:'bil-1',brand:'Merke',model:'Bil',trim:'En',verified:true,price:300000,checked:'2026-12-01'};
  const old = {...fresh,id:'bil-2',trim:'To',price:250000,checked:'2026-11-30'};
  const recent = {...fresh,id:'bil-3',trim:'Tre',price:225000,verified:false};
  const data = {cars:[fresh,old,recent],offers:[]};
  const date = '2026-12-31';
  assert.equal(priceStatus(marketPrice(old,[],date)),'Over 30 dager siden prissjekk');
  assert.deepEqual(findCars(data,{price:'350000'},[],date).map(car=>car.id),['bil-1']);
  assert.deepEqual(findCars(data,{price:'350000',show:'variants',estimate:'1',sort:'price'},[],date).map(car=>car.id),
    ['bil-1','bil-3','bil-2']);
});

test('comparison highlights skip unknown and unconfirmed figures for the entire group',()=>{
  const cars = [
    {id:'one',fuel:'Elbil',range:450,boot:400,tow:1300,chargeMinutes:20},
    {id:'two',fuel:'Elbil',range:420,boot:410,tow:null,chargeMinutes:31},
    {id:'three',fuel:'Elbil',range:430,boot:400,tow:1100,chargeMinutes:29}
  ];
  const prices = new Map(cars.map((car,index)=>[car.id,{value:300000+index*10000,verified:index!==0}]));
  const facts = comparisonFacts(cars,prices);
  assert.deepEqual(facts.map(item=>item.label),['Rekkevidde (WLTP)','Bagasjerom','Oppgitt ladetid (10–80 %)']);
  assert.equal(facts[0].car.id,'one');
  assert.equal(facts[0].difference,'20 km lengre rekkevidde enn neste');
});

test('portable files omit private details by default and merge variant IDs without overwriting local notes',()=>{
  const current = {favorites:['ute-av-katalogen'],compare:['bil-1','bil-2','bil-3'],searches:[],
    notes:{'bil-1':{notes:'Lokalt notat',checks:['cargo'],price:323000,until:'2026-12-31'}}};
  const incoming = {favorites:['bil-5'],compare:['bil-4'],searches:[{query:'q=Volvo&invalid=1',label:'Volvo'}],
    notes:{'bil-1':{text:'Annet notat',checks:['drive']},'bil-4':{text:'Sjekk plass',price:333000,until:'2026-12-30'}}};
  assert.equal(Object.hasOwn(createBackup(current,false),'notes'),false);
  const backup = parseBackup(JSON.stringify(createBackup(incoming,true)));
  const merged = mergeBackup(current,backup);
  assert.deepEqual(merged.compare,current.compare);
  assert.deepEqual(merged.favorites,['ute-av-katalogen','bil-5','bil-4']);
  assert.deepEqual(merged.notes['bil-1'],{text:'Lokalt notat',checks:['space','drive'],price:323000,until:'2026-12-31'});
  assert.equal(merged.notes['bil-4'].price,333000);
  assert.equal(merged.conflicts,1);
  assert.equal(merged.overflow,true);
  assert.equal(merged.searches[0].query,'q=Volvo');
  assert.throws(()=>parseBackup(' '.repeat(1_000_001)),/større/);
  assert.throws(()=>parseBackup(JSON.stringify({...backup,version:2})),/Bilkjøpsguide/);
});
