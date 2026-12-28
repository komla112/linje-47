import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readCatalog } from '../build.mjs';
import { buyerCatalogLink, buyerCriteria, buyerMatches, campaignPreview, financingQuote, ownershipCost, priceWithAdditions, purchaseLoanLink, purchaseSelection } from '../public/purchase.js';
import { renderPage } from '../src/site.mjs';

const date='2026-12-14';
const vehicle = (id,price,range,other={})=>({
  id,brand:'Test',model:id,trim:'Standard',price,fuel:'Elbil',drive:'Forhjulstrekk',
  availability:'Oppført for salg',checked:date,verified:true,range,seats:5,boot:400,tow:1000,...other
});

test('the car and loan quote share verified option prices and preserve unknown costs',()=>{
  const car = vehicle('testbil',347900,400,{equipment:[
    {id:'feste',status:'extra',price:12625}, {id:'hjul',status:'extra'}, {id:'varme',status:'standard'}
  ]});
  const fields = new URLSearchParams('utstyr=feste&utstyr=feste&utstyr=hjul&utstyr=varme&utstyr=ukjent&tillegg=5000&levering=0');
  const selected = purchaseSelection(car,fields);
  assert.deepEqual(selected.equipment.map(item=>item.id),['feste']);
  assert.equal(selected.delivery,0);
  assert.equal(priceWithAdditions(car.price,selected),365525);
  assert.equal(priceWithAdditions(null,selected),null);
  assert.equal(purchaseSelection(car,new URLSearchParams('tillegg=-12&levering=1000001')).added,0);
  const offer = {id:'rente',financePrice:350000,rate:4.99,afterRate:7.4,loanYears:5,months:36,minDeposit:20};
  const preview = campaignPreview(offer,car.price,selected);
  assert.equal(preview.price,367625);
  assert.equal(preview.deposit,73525);
  assert.equal(preview.quote.missingFees,true);
  assert.deepEqual(preview.quote.phases.map(phase=>phase.months),[36,24]);
  assert.equal(purchaseLoanLink(car,offer,selected),'/finansiering/?bil=testbil&tilbud=rente&utstyr=feste&tillegg=5000&levering=0');
});

test('buyer recommendations keep hard requirements and separate unknown values',()=>{
  const data={offers:[],cars:[
    vehicle('riktig',299900,425),
    vehicle('andre-utgave',289900,410,{model:'riktig'}),
    vehicle('rekkevidde-ukjent',280000,null),
    vehicle('pris-ukjent',285000,430,{verified:false}),
    vehicle('ulik-prort',260000,350),
    vehicle('over-budsjett',300001,500),
    vehicle('kommer',270000,450,{availability:'Kommende'}),
    vehicle('utlopt',290000,480,{priceUntil:'2026-12-12'})
  ]};
  const result=buyerMatches(data,{price:300000,range:400,seats:5,priority:'range'},date);
  assert.deepEqual(result.confirmed.map(item=>item.car.id),['riktig']);
  assert.deepEqual(result.uncertain.map(item=>[item.car.id,item.missing]),[
    ['utlopt',['price']],['pris-ukjent',['price']],['rekkevidde-ukjent',['range']]
  ]);
  const within=buyerMatches(data,{price:300000,range:400,seats:5,priority:'price'},date);
  assert.equal(within.confirmed[0].car.id,'andre-utgave');
  assert.match(buyerCatalogLink({price:300000,awd:true,priority:'range'}),/price=300000&drive=Firehjulstrekk&sort=range/);
  assert.deepEqual(buyerCriteria({price:'',range:-1,tow:'text',priority:'not-a-priority'}),{priority:'price'});
});

const common={years:5,annualKm:15000,electricityPrice:1.2,fuelPrice:23,depositPercent:20,termYears:8,rate:0,setup:2000,monthlyFee:50,otherAnnual:4000};
const ev={price:300000,resalePercent:50,powerShare:100,energyUse:18,fuelUse:null,insuranceAnnual:10000,serviceAnnual:5000};

test('ownership excludes loan principal from ownership costs and reports remaining debt',()=>{
  const result=ownershipCost(common,ev);
  assert.equal(result.total,266200);
  assert.equal(result.remainingDebt,90000);
  assert.equal(result.depreciation,150000);
  assert.equal(result.interest,0);
  assert.equal(result.fees,5000);
  assert.equal(result.energy,16200);
  assert.equal(result.loanMonthly,2550);
  assert.equal(result.cashAtPurchase,62000);
  assert.ok(Math.abs(result.monthlyPayments-4403.33)<0.1);
  assert.ok(Math.abs(result.monthly-4436.67)<0.1);
  const cash=ownershipCost({...common,depositPercent:100},ev);
  assert.equal(cash.fees,0);
  assert.equal(cash.remainingDebt,0);
  assert.equal(cash.loanMonthly,0);
  assert.equal(cash.cashAtPurchase,300000);
  assert.equal(cash.monthlyPayments,cash.monthlyRunning);
});

test('ownership uses both energy channels for plug-in hybrids and requires known inputs',()=>{
  const caseA={...ev,powerShare:50,fuelUse:6};
  const result=ownershipCost(common,caseA);
  assert.equal(result.energy,59850);
  assert.equal(ownershipCost(common,{...caseA,energyUse:null}),null);
  assert.ok(ownershipCost(common,{...caseA,powerShare:0,energyUse:null}));
  assert.equal(ownershipCost(common,{...ev,price:null}),null);
});

test('charging away changes only the electricity share of plug-in hybrid energy costs',()=>{
  const hybrid={...ev,powerShare:50,fuelUse:6};
  const settings={...common,chargeAwayPercent:25,awayElectricityPrice:5.2};
  assert.equal(ownershipCost(settings,hybrid).energy,66600);
  assert.equal(ownershipCost({...settings,awayElectricityPrice:null},hybrid),null);
  assert.ok(ownershipCost({...settings,awayElectricityPrice:0},hybrid));
  assert.equal(ownershipCost({...settings,chargeAwayPercent:100},ev).energy,70200);
  assert.equal(ownershipCost({...settings,awayElectricityPrice:null},{...hybrid,powerShare:0}).energy,103500);
});

test('ownership honors campaign interest changes, financed fees and equity requirements',()=>{
  const offer={rate:0,afterRate:6,months:36,loanYears:8,setup:960,setupFinanced:true,monthlyFee:0,minDeposit:20};
  const result=ownershipCost({...common,years:2},{...ev,promotion:offer});
  assert.equal(result.loanMonthly,2510);
  assert.ok(result.loanLater>result.loanMonthly);
  assert.equal(result.interest,0);
  assert.equal(result.fees,960);
  assert.equal(result.remainingDebt,180720);
  assert.equal(result.cashAtPurchase,60000);
  assert.equal(result.monthlyPaymentsLater,result.loanLater+result.monthlyRunning);
  assert.equal(ownershipCost({...common,depositPercent:10},{...ev,promotion:offer}),null);
  assert.ok(ownershipCost(common,{...ev,promotion:offer}).interest>0);
  const undocumented=ownershipCost(common,{...ev,promotion:{...offer,setup:null,monthlyFee:null}});
  assert.equal(undocumented.fees,0);
  assert.equal(undocumented.missingFees,true);
});

test('loan comparisons distinguish unknown fees, zero fees and campaign eligibility',()=>{
  const terms={price:300000,deposit:60000,years:5,rate:0,setup:null,monthlyFee:null};
  const incomplete=financingQuote(terms);
  assert.equal(incomplete.missingFees,true);
  assert.equal(incomplete.total,300000);
  const known=financingQuote({...terms,setup:0,monthlyFee:0});
  assert.equal(known.missingFees,false);
  assert.equal(known.phases[0].amount,4000);
  assert.deepEqual(financingQuote(terms,{minDeposit:25,requiresLoan:true}),{minimum:75000});
  assert.deepEqual(financingQuote({...terms,deposit:300000},{requiresLoan:true}),{needsLoan:true});
});

test('purchase pages and PWA manifest share public routes',async()=>{
  const data=await readCatalog();
  const manifest=JSON.parse(await readFile(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
  assert.equal(manifest.display,'standalone');
  for (const icon of manifest.icons) {
    const img=await readFile(new URL('../public'+icon.src,import.meta.url));
    const [width,height]=icon.sizes.split('x').map(Number);
    assert.equal(img.readUInt32BE(16),width);
    assert.equal(img.readUInt32BE(20),height);
  }
  assert.match(renderPage('/bilvelger/',data),/id="buyer-form"/);
  assert.match(renderPage('/eierkostnad/',data),/id="ownership-form"/);
  assert.match(renderPage('/app/',data),/Installer Bilkjøpsguide/);
  assert.match(renderPage('/sammenlign/',data),/id="compare-cost-link"/);
  assert.match(renderPage('/finansiering/',data),/Løpetid for kampanjen/);
  assert.match(renderPage('/',data),/rel="manifest"/);
});
