import test from 'node:test';
import assert from 'node:assert/strict';
import {readCatalog,publicCatalog} from '../build.mjs';
import {validateCatalog} from '../src/catalog.mjs';
import {catalogFilters,findCars,marketPrice,listResults,chineseBrands} from '../public/core.js';
import {carDetail,catalog} from '../public/view.js';
import {variants,compareVariants,linksFrom,headlines} from '../scripts/market-data.mjs';
import links from '../content/variant-links.json' with {type:'json'};

const data=await readCatalog();
const date='2026-12-27';
test('EV coverage includes new Chinese marques, body styles and premium variants',()=>{
  const ev=findCars(data,{fuel:'Elbil'},[],date);
  assert.ok(ev.length>=850);
  const china=findCars(data,catalogFilters({china:'1'}),[],date);
  assert.deepEqual(new Set(china.map(c=>c.brand)),chineseBrands);
  assert.deepEqual(findCars(data,{q:'Kina'},[],date),china);
  assert.ok(china.some(c=>c.model==='Z9GT' && c.price>1000000));
  assert.ok(china.some(c=>c.brand==='JAC' && c.body==='Pickup'));
  const xpeng=listResults(data,{brand:'XPENG'},[],date);
  assert.ok(xpeng.variantCount>=15);
  for (const model of ['L03','L05','G6','G9','G9L','P7+','X9']) assert.ok(xpeng.cars.some(c=>c.model===model),model);
  const seven=findCars(data,{q:'xpeng g9l',seats:'7'},[],date);
  assert.ok(seven.length && seven.every(c=>c.seats>=7));
  const x9=xpeng.cars.find(car=>car.model==='X9');
  const query=new URLSearchParams('q=xpeng+x9');
  assert.match(catalog(data,{query}),/\/media\/modell-xpeng-x9\.webp/);
  assert.match(catalog({...data,cars:[{...x9,image:null}]},{query}),/extra-facts/);
  assert.ok(ev.some(c=>c.brand==='Porsche' && c.price>2000000));
  assert.ok(ev.some(c=>c.brand==='Maserati' && c.body==='Kabriolet'));
  assert.ok(ev.some(c=>c.price>3000000));
  assert.equal(new Set(ev.map(c=>[c.brand,c.model,c.trim].join('|').toLowerCase())).size,ev.length);
  const ids=new Set(ev.map(c=>c.id));
  for (const id of Object.values(links)) assert.ok(ids.has(id),id);
});

test('announced models can be found but cannot be priced as free or verified',()=>{
  const publicData=publicCatalog(data);
  const car=findCars(publicData,{china:'1',availability:'Kommende',q:'AVATR 07L'},[],date)[0];
  assert.ok(car);
  assert.equal(marketPrice(car,[],date).value,null);
  assert.equal(findCars(publicData,{price:'25000000'},[],date).some(c=>!c.price),false);
  assert.ok(!findCars(publicData,{verified:'1'},[],date).includes(car));
  assert.match(catalog(publicData),/Kinesiske elbilmerker/);
  const detail=carDetail(car,publicData);
  assert.match(detail,/Norsk pris avventes/);
  assert.doesNotMatch(detail,/purchase-cta/);
  for (const change of [{price:0},{availability:'Oppført for salg'},{verified:true},{priceType:'Oppgitt pris'}]) {
    assert.ok(validateCatalog({...data,cars:[{...car,...change}],offers:[],articles:[]},()=>true).length);
  }
});

test('market parser reads only EVs, does not execute source code and flags changed layouts',()=>{
  const sample='models:{kol:["id","merke","modell","href"],rader:[["m","Test","A","/test/a"]]},'+
    'variants:{kol:["modelId","href","variantNavn","drivlinje","pris","prelansering","land","kode"],rader:['+
    '["m","./awd","AWD+","Fullelektrisk",499000,false,aa,[{nivaa:"pris"}]],'+
    '["m","./hybrid","Hybrid","Ladbar hybrid",299000,false,aa,[]]]}';
  const rows=variants(sample);
  assert.deepEqual(rows,[{brand:'Test',model:'A',path:'/test/a/awd',trim:'AWD+',price:499000,coming:false}]);
  assert.throws(()=>variants(sample.replace('499000','process.exit(1)')));
  assert.throws(()=>variants('Feil side'));
  const car={...data.cars[0],brand:'Test',model:'A',price:501000,source:'https://test.no/a'};
  const testData={cars:[car],offers:[]};
  const missing=compareVariants(rows,testData,{},date);
  assert.deepEqual(missing.added[0].similar,[car.id]);
  const known={'/test/a/awd':car.id,'/test/a/old':'gammel'};
  const result=compareVariants(rows,testData,known,date);
  assert.equal(result.matched,1);
  assert.equal(result.absent.length,1);
  assert.equal(result.prices[0].current,501000);
  assert.equal(compareVariants([{...rows[0],coming:true}],testData,known,date).status.length,1);
});

test('discovery handles dealer links, sitemaps, feeds and newspaper pages',()=>{
  const url='https://example.no/';
  const html='<a href=biler/a/>A</a><a href="/biler/a?x=1">A</a><a href="https://other.no/biler/b">B</a><loc>https://example.no/biler/c</loc>';
  assert.deepEqual(linksFrom(html,url,'^/biler/'),[url+'biler/a',url+'biler/c']);
  assert.equal(headlines('<item><title><![CDATA[Ny bil]]></title><link>https://example.no/bil</link></item>',url)[0].title,'Ny bil');
  assert.equal(headlines('<a href="/ny-bil/123456">Bil</a>',url)[0].title,'ny bil');
});
