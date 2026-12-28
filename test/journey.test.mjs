import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createBuild, readCatalog, publicCatalog, publicPath } from '../build.mjs';
import { renderPage } from '../src/site.mjs';
import { catalogFilters, catalogReview, findCars, garageClearance, isActive, loan, marketPrice } from '../public/core.js';
import { specs } from '../public/specs.js';
import { winterTestFor, winterTests } from '../public/winter.js';
import { articleCard, articleDetail, carCard, comparisonDimensions, winterComparison } from '../public/view.js';
import { approvedStaticMedia } from '../src/media.mjs';
import { validate } from '../src/validate.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const data = await readCatalog();
const catalog = publicCatalog(data);
const on = '2026-12-11';
test('winter tests identify the tested variant and keep related results out of the highlight',()=>{
  const byId=new Map(data.cars.map(car=>[car.id,car]));
  for (const test of winterTests) {
    assert.equal(new URL(test.source).protocol,'https:');
    assert.ok(data.cars.some(car=>car.brand===test.brand && car.model===test.model),test.model);
    if (test.carId) {
      assert.equal(byId.get(test.carId)?.model,test.model);
      assert.equal(winterTestFor(byId.get(test.carId)),test);
    }
  }
  const cross=byId.get('hyundai-inster-long-range-cross');
  const inster=byId.get('hyundai-inster-standard-range-advanced');
  assert.match(carCard(cross,data,false,'price','','winter'),/256 km/);
  assert.match(carCard(inster,data,false,'price','','winter'),/En annen utgave er testet/);
  assert.doesNotMatch(carCard(inster,data,false,'price','','winter'),/256 km/);
  assert.match(winterComparison([inster]),/Se test av en annen utgave[\s\S]*256 km/);
  assert.match(winterComparison([byId.get('smart-5-brabus-awd')]),/Avbrutt[\s\S]*16 min/);
  assert.match(winterComparison([byId.get('renault-5-e-tech-techno-52-kwh')]),/Anslått rekkevidde[\s\S]*265 km/);
  const filters=catalogFilters({fuel:'Elbil',sort:'price',highlight:'winter'});
  assert.equal(filters.highlight,'winter');
  assert.deepEqual(findCars(data,filters,[],on),findCars(data,{fuel:'Elbil',sort:'price'},[],on));
});

test('the winter test index includes all catalog illustrations and compares only matched variants',()=>{
  const page=renderPage('/vintertest/',data);
  assert.match(renderPage('/',data),/href="\/vintertest\/"/);
  assert.equal([...page.matchAll(/data-winter-result=/g)].length,winterTests.length);
  assert.equal([...page.matchAll(/class="winter-car-image"/g)].length,winterTests.length);
  assert.equal([...page.matchAll(/data-compare=/g)].length,winterTests.filter(test=>test.carId).length);
  assert.match(page,/Testede varianter/);
  assert.match(page,/Tester av andre utgaver/);
});

test('winter results show the measured figures before the variant, sources and conditions',()=>{
  const sealion=data.cars.find(car=>car.id==='byd-sealion-7-excellence-awd');
  const inster=data.cars.find(car=>car.id==='hyundai-inster-long-range-cross');
  const untestedInster=data.cars.find(car=>car.id==='hyundai-inster-standard-range-advanced');
  const html=winterComparison([sealion]);
  const sources=html.match(/<details class="disclosure winter-conditions"><summary>Kilder og testforhold<\/summary>[\s\S]*?<\/details>/)?.[0];
  assert.ok(sources);
  assert.match(sources,/NAF og Motor · El Prix vinter 2025/);
  assert.match(sources,/−6 til \+8 °C langs ruta/);
  assert.match(sources,/91,3 kWh/);
  assert.match(sources,/502 km/);
  assert.match(sources,/naf\.no/);
  const overview=html.replace(sources,'');
  assert.match(overview,/429 km[\s\S]*31 min/);
  assert.doesNotMatch(overview,/El Prix vinter 2025|−6 til \+8 °C|502 km|91,3 kWh/);
  assert.match(winterComparison([sealion,inster]),/Bilene ble testet under ulike forhold/);
  assert.doesNotMatch(winterComparison([sealion,untestedInster]),/Bilene ble testet under ulike forhold/);
});

test('published news has an approved image on the card and article, with a fallback for new entries',()=>{
  const articles=data.articles.filter(article=>article.published);
  assert.ok(articles.length);
  for (const article of articles) {
    assert.ok(approvedStaticMedia.has(article.image),article.id);
    const image='<img src="'+article.image+'"';
    const card=articleCard(article);
    assert.ok(card.includes(image),article.id);
    assert.equal([...card.matchAll(/<a\s/g)].length,1,article.id);
    assert.ok(articleDetail(article,data).includes(image),article.id);
  }
  const pendingImage={...articles[0],image:null,imageSource:null};
  assert.match(articleCard(pendingImage),/src="\/media\/fjord\.webp"/);
  assert.match(articleDetail(pendingImage,data),/src="\/media\/fjord\.webp"/);
});

test('garage clearance uses unfolded mirrors and handles a single input, zero clearance and missing vehicle dimensions',()=>{
  const cross=catalog.cars.find(car=>car.id==='hyundai-inster-long-range-cross');
  const modelY=catalog.cars.find(car=>car.id==='tesla-model-y-bakhjulsdrift');
  const luna=catalog.cars.find(car=>car.id==='changan-deepal-s05-awd-luna');
  const space={length:470,width:205};
  assert.deepEqual(garageClearance(cross,space),{length:85.5,width:17.5});
  assert.deepEqual(garageClearance(modelY,space),{length:-9.7,width:-7.9});
  assert.deepEqual(garageClearance(modelY,{width:212.9}),{length:null,width:0});
  assert.deepEqual(garageClearance(luna,space),{length:null,width:null});
  assert.match(comparisonDimensions([cross]),/Størrelse og garasjesjekk/);
  const comparison=comparisonDimensions([cross,modelY,luna]);
  assert.match(comparison,/Smaleste bredde \(cm\)/);
  assert.match(comparison,/Mål ikke oppgitt/);
  assert.match(comparison,/Kilde for mål/);
});

test('manufacturer charge times retain their sources and remain distinct from winter test times',()=>{
  const aurora=catalog.cars.find(car=>car.id==='changan-deepal-s05-awd-aurora-plus');
  const ev4=catalog.cars.find(car=>car.id==='kia-ev4-air-standard-range');
  assert.equal(ev4.chargeMinutes,29);
  assert.equal(aurora.chargeMinutes,23);
  assert.equal(aurora.equipment.find(item=>item.id==='panoramic-glass-roof').status,'standard');
  assert.equal(new URL(ev4.chargeTimeSource).protocol,'https:');
  assert.match(carCard(ev4,data,false,'price','','charge'),/Oppgitt ladetid[\s\S]*Kilde for ladetid/);
  assert.match(carCard(aurora,data,false,'price','','charge'),/Se vintertesten/);
  assert.doesNotMatch(carCard(aurora,data,false,'price','','charge'),/Oppgitt ladetid/);
});

test('a standalone model number does not match a digit in a battery size',()=>{
  const matches=findCars(data,{q:'Renault 5'},[],on);
  assert.ok(matches.some(car=>car.model==='5 E-Tech'));
  assert.ok(matches.every(car=>car.model!=='4 E-Tech'));
  assert.ok(findCars(data,{q:'Renault 4 52'},[],on).some(car=>car.model==='4 E-Tech'));
});
test('every variant exports a stable and identical field set',()=>{
  assert.deepEqual(validate(data,publicPath),[]);
  const keys = Object.keys(catalog.cars[0]);
  for (const car of catalog.cars) {
    assert.deepEqual(Object.keys(car),keys);
    assert.ok(specs.every(spec=>Object.hasOwn(car,spec.key)));
    assert.ok(car.source.startsWith('https://'));
  }
  assert.ok(data.cars.length>=125);
});

test('combined filters use variant price and Norwegian search spellings',()=>{
  assert.ok(findCars(data,{q:'skoda elroq'}).some(car=>car.id==='skoda-elroq-essence-60'));
  assert.ok(findCars(data,{q:'citroen e-c3'}).length);
  assert.ok(findCars(data,{q:'VW id4'}).some(car=>car.id==='volkswagen-id4-businessline'));
  assert.ok(findCars(data,{q:'volkswagen id4'}).some(car=>car.id==='volkswagen-id4-businessline'));
  assert.ok(findCars(data,{q:'volkswagen ID 4'}).some(car=>car.id==='volkswagen-id4-businessline'));
  const diesels=findCars(data,{fuel:'Diesel'},[],on);
  assert.ok(diesels.some(car=>car.id==='mazda-cx60-exclusive-diesel-awd'));
  assert.ok(diesels.every(car=>car.fuel==='Diesel'));
  assert.ok(findCars(data,{rate:1},[],on).some(car=>car.id==='volkswagen-id-polo-life-37-kwh-116-hk'));
  assert.ok(!findCars(data,{rate:1},[],on).some(car=>car.id==='volkswagen-id-polo-trend-37-kwh-116-hk'));
  assert.equal(findCars(data,{rate:1},[],'2027-01-01').length,0);
  const towCars=findCars(data,{drive:'Firehjulstrekk',seats:'7',tow:'2000'},[],on);
  assert.ok(towCars.some(car=>car.id==='kia-ev9-air-awd-7-seter'));
  assert.ok(towCars.some(car=>car.id==='hyundai-ioniq-9-exclusive-awd-7'));
  assert.ok(towCars.every(car=>car.drive==='Firehjulstrekk' && car.seats>=7 && car.tow>=2000));
  assert.deepEqual(findCars(data,{saved:'1'},['skoda-elroq-essence-60'],on).map(car=>car.id),['skoda-elroq-essence-60']);
});

test('expiry is inclusive and restores reference prices',()=>{
  const car = data.cars.find(item=>item.id==='renault-5-e-tech-evolution-40-kwh');
  const offer = data.offers.find(item=>item.car===car.id);
  assert.equal(isActive(offer,offer.end),true);
  assert.equal(isActive(offer,'2027-01-01'),false);
  assert.deepEqual([marketPrice(car,data.offers,offer.end).value,marketPrice(car,data.offers,offer.end).verified],[249900,true]);
  assert.equal(marketPrice(car,data.offers,'2027-01-01').value,269900);
  assert.equal(marketPrice({...car,priceUntil:'2026-12-31'},data.offers,'2027-01-01').value,null);
  assert.equal(findCars(data,{offer:1},[],'2027-01-01').length,0);
});

test('verified price filters use the active campaign and archived prices stay private',()=>{
  const micra=data.cars.find(car=>car.id==='nissan-micra-40-kwh-engage-fwd');
  const archivedOffer=data.offers.find(offer=>offer.id==='micra-engage-pris');
  const sample={...data,offers:[{...archivedOffer,archived:false,verified:false}]};
  assert.equal(micra.verified,true);
  assert.equal(marketPrice(micra,sample.offers,on).verified,false);
  assert.ok(!findCars(sample,{verified:'1'},[],on).includes(micra));
  assert.ok(findCars(sample,{verified:'1'},[],'2027-01-01').includes(micra));
  assert.ok(catalogReview(sample,on).offers.some(offer=>offer.id===archivedOffer.id));
  assert.equal(marketPrice(micra,data.offers,on).value,micra.price);
  assert.ok(!catalog.offers.some(offer=>offer.id===archivedOffer.id));
  assert.ok(!catalogReview(data,on).offers.some(offer=>offer.id===archivedOffer.id));
});

test('annuity calculator handles zero rate, changing rate and all-cash purchase',()=>{
  assert.equal(loan({price:96000,deposit:0,years:8,rate:0}).regular,1000);
  assert.equal(loan({price:96000,deposit:96000,years:8,rate:7.5}).total,96000);
  assert.equal(loan({price:1000,deposit:1001,years:8,rate:7.5}),null);
  const base = loan({price:350000,deposit:50000,years:8,rate:7.5});
  assert.ok(Math.abs(base.regular-4165.08)<1);
  const promotion = loan({price:350000,deposit:50000,years:8,rate:7.5,introRate:0,introMonths:36});
  assert.deepEqual(promotion.phases.map(p=>p.months),[36,60]);
  assert.equal(promotion.phases[0].amount,3125);
  assert.ok(promotion.phases[1].amount>3125 && promotion.total<base.total);
  const fees = loan({price:96000,deposit:0,years:8,rate:0,setup:960,setupFinanced:true,monthlyFee:25});
  assert.equal(fees.principal,96960);
  assert.equal(fees.regular,1035);
  assert.equal(fees.expense,3360);
});

test('build excludes article drafts and exposes no admin files',async()=>{
  const temp = await mkdtemp(join(tmpdir(),'bilguide-'));
  try {
    const draft = {...data.articles[0],id:'test-utkast-123',published:false};
    await createBuild({...data,articles:[...data.articles,draft]},temp);
    const built = JSON.parse(await readFile(join(temp,'api/v1/catalog.json'),'utf8'));
    assert.equal(built.articles.some(article=>article.id===draft.id),false);
    const folders = await readdir(temp);
    assert.ok(!folders.includes('studio'));
    for (const folder of ['','biler','kampanjer','nyheter','sammenlign','finansiering','om']) {
      const p = await readFile(join(temp,folder,'index.html'),'utf8');
      assert.ok(p.includes('lang="nb"') && p.includes('id="hovedinnhold"'));
    }
    const detail=await readFile(join(temp,'biler/skoda-elroq-essence-60/index.html'),'utf8');
    assert.ok(detail.includes('Škoda Elroq') && detail.includes('Tilhengervekt med brems'));
    const mobileSearch=await readFile(join(temp,'biler/index.html'),'utf8');
    assert.match(mobileSearch,/aria-controls="filter-options"/);
    assert.match(mobileSearch,/Kun med kampanjerente/);
  } finally { await rm(temp,{recursive:true,force:true}); }
});
