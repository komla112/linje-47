import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultCostSettings, ownershipCost } from '../public/purchase.js';
import { normalizeJourney } from '../mobile/web/logic.js';
import { addRecent, changeHunt, fastestOffer, incomingDealerCars, mergeMobileBackup,
  mobileBackup, quoteQuestions, summaryParts, summaryText, unknownQuoteCosts } from '../mobile/web/journey-tools.js';

test('recent cars stay ordered, deduplicated and capped',()=>{
  assert.deepEqual(addRecent(['kia','volvo','bmw'],'volvo'),['volvo','kia','bmw']);
  assert.deepEqual(addRecent(['kia','volvo','bmw'],'audi'),['audi','kia','volvo']);
});

test('net trade-in reduces financing without lowering the purchase or resale price',()=>{
  const car={price:400000,resalePercent:50,powerShare:100,energyUse:18,insuranceAnnual:10000,serviceAnnual:5000};
  const ordinary=ownershipCost(defaultCostSettings,car);
  const traded=ownershipCost({...defaultCostSettings,tradeIn:100000},car);
  assert.equal(traded.financed,ordinary.financed-100000);
  assert.equal(traded.cashAtPurchase,ordinary.cashAtPurchase);
  assert.equal(traded.depreciation,ordinary.depreciation);
  assert.equal(traded.tradeIn,100000);
  assert.ok(traded.monthly<ordinary.monthly);
  const cash=ownershipCost({...defaultCostSettings,depositPercent:100,tradeIn:100000},car);
  assert.equal(cash.cashAtPurchase,300000);
  assert.equal(cash.financed,0);
  assert.equal(ownershipCost({...defaultCostSettings,tradeIn:-50},car),null);
  const promo={...car,promotion:{minDeposit:30,loanYears:5,rate:2,afterRate:6,months:12,setup:0,monthlyFee:0}};
  assert.equal(ownershipCost(defaultCostSettings,promo),null);
  assert.ok(ownershipCost({...defaultCostSettings,tradeIn:50000},promo));
  assert.equal(ownershipCost({...defaultCostSettings,tradeIn:400000},promo),null);
});

test('dealer questions follow missing terms, and delivery compares only valid dated offers',()=>{
  const complete={fees:0,tires:'extra',tiresPrice:10000,delivery:'2027-10-12',until:'2027-10-08'};
  assert.deepEqual(quoteQuestions(complete),[]);
  assert.match(quoteQuestions({...complete,tiresPrice:null})[0],/vinterhjulene/);
  assert.equal(fastestOffer([{...complete,delivery:'2027-09-12'},complete,
    {delivery:'2027-01-01',until:'2000-01-01'}]),'2027-09-12');
  assert.equal(fastestOffer([complete,{delivery:''}]),'');
});

test('a shared link yields an exact variant only for unambiguous catalog evidence',()=>{
  const car={id:'ev3-air',brand:'Kia',model:'EV3',maker:'https://www.kia.no/ev3/',source:'https://www.kia.no/ev3/air'};
  const other={...car,id:'ev3-plus',source:'https://www.kia.no/ev3/plus'};
  const catalog={cars:[car,other]};
  assert.deepEqual(incomingDealerCars(catalog,'Se https://kia.no/ev3/air?utm_source=news'),[{car,exact:true}]);
  assert.equal(incomingDealerCars(catalog,'https://kia.no/ev3/')[0].exact,false);
  assert.equal(incomingDealerCars(catalog,'https://forhandler.no/lager/kia-ev3-air')[0].car,car);
  assert.deepEqual(incomingDealerCars(catalog,'https://example.com/ev3/air'),[]);
  assert.deepEqual(incomingDealerCars(catalog,'file:///tmp/kia-ev3'),[]);
});

test('offer totals distinguish unconfirmed additions from a confirmed zero',()=>{
  assert.deepEqual(unknownQuoteCosts({tires:'included',fees:null}),['gebyrer']);
  assert.deepEqual(unknownQuoteCosts({tires:'extra',tiresPrice:null,fees:0}),['vinterhjul']);
  assert.deepEqual(unknownQuoteCosts({tires:'extra',tiresPrice:0,fees:0}),[]);
});

test('the purchase summary limits entries and requires explicit inclusion of notes',()=>{
  const entry={title:'Kia EV3 · Air',price:'320 000 kr',estimate:{monthly:4800,years:5},note:'Privat notat'};
  const text=summaryText([entry,entry,entry,{...entry,title:'Aldri i oversikten'}],false);
  assert.match(text,/per måned/);
  assert.doesNotMatch(text,/Privat notat|Aldri i oversikten/);
  assert.match(summaryText([entry],true),/Privat notat/);
});

test('the purchase preview and share text identify outstanding additions for the chosen offer',()=>{
  const entry={title:'Kia EV3',price:'Manglende pris',offer:{price:350000,dealer:'Vest',fees:null,tires:'unknown'}};
  const [line]=summaryParts(entry,false);
  assert.match(line,/hos Vest/);
  assert.match(line,/Avklar gebyrer og vinterhjul/);
  assert.ok(summaryText([entry],false).includes(line));
  assert.doesNotMatch(summaryText([{...entry,offer:{...entry.offer,fees:0,tires:'included'}}],false),/Avklar/);
});

test('archiving preserves notes and drafts, reopening keeps the new hunt, and backup keeps archives private',()=>{
  const state=normalizeJourney({favorites:['volvo'],compare:['volvo'],notes:{volvo:{text:'Sikt'}},
    reminders:{'drive.volvo':{car:'volvo',at:Date.now()+3000}}});
  const draft=[['volvo',{entries:{'/tradeIn':'75000'},cars:[{id:'volvo'}]}]];
  const archived=changeHunt(state,draft,{id:'first',name:'Familiebil',at:1});
  assert.deepEqual(archived.state.compare,[]);
  assert.equal(archived.state.archives[0].state.notes.volvo.text,'Sikt');
  assert.deepEqual(archived.state.archives[0].state.reminders,{});
  assert.equal(mobileBackup(archived.state,false).archives,undefined);
  const restored=mergeMobileBackup(normalizeJourney(null),JSON.stringify(mobileBackup(archived.state,true)));
  assert.equal(restored.state.archives[0].id,'first');
  const other=normalizeJourney({...restored.state,compare:['kia']});
  const reopened=changeHunt(other,[],{id:'second',name:'Ny',at:2,reopen:'first'});
  assert.deepEqual(reopened.state.compare,['volvo']);
  assert.deepEqual(reopened.state.archives[0].state.compare,['kia']);
  assert.equal(reopened.drafts[0][1].entries['/tradeIn'],'75000');
});

test('optional private backup restores saved calculation inputs and keeps local edits on import',()=>{
  const state=normalizeJourney({costSettings:{annualKm:10000},costs:{kia:{price:370000},volvo:{price:400000,annualKm:18000}}});
  assert.equal(mobileBackup(state,false).costs,undefined);
  const backup=mobileBackup(state,true);
  assert.equal(backup.costs.kia.annualKm,10000);
  assert.equal(backup.costs.volvo.annualKm,18000);
  const local=normalizeJourney({costs:{kia:{price:380000}}});
  const result=mergeMobileBackup(local,JSON.stringify(backup));
  assert.equal(result.state.costs.kia.price,380000);
  assert.equal(result.state.costs.volvo.price,400000);
  assert.equal(result.state.costs.volvo.annualKm,18000);
  assert.equal(result.conflicts,1);
  const publicFile={...mobileBackup(state,false),costs:backup.costs};
  assert.deepEqual(Object.keys(mergeMobileBackup(local,JSON.stringify(publicFile)).state.costs),['kia']);
});
