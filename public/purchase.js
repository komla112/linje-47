import { carTitle, loan, marketPrice, measure, nok, today } from './core.js';

const limits = {price:25000000,range:1500,seats:12,boot:5000,tow:5000};
const priorityValue = {
  price: item=>-item.price,
  range: item=>item.car.range,
  space: item=>item.car.boot,
  towing: item=>item.car.tow
};
const numeric = value => typeof value === 'number' && Number.isFinite(value);

export function buyerCriteria(values) {
  const out = {};
  for (const [key,max] of Object.entries(limits)) {
    const value = Number(values[key]);
    if (Number.isInteger(value) && value>=1 && value<=max) out[key]=value;
  }
  if (['Elbil','Ladbar hybrid','Hybrid','Bensin','Diesel'].includes(values.fuel)) out.fuel=values.fuel;
  if (values.awd === true || values.awd === '1') out.awd=true;
  if (values.verified === true || values.verified === '1') out.verified=true;
  out.priority=Object.hasOwn(priorityValue,values.priority) ? values.priority : 'price';
  return out;
}

export function matchingBuyerVariants(data,needs,date=today()) {
  const results = {confirmed:[],uncertain:[]};
  const required = ['range','seats','boot','tow'].filter(key=>needs[key]!==undefined);
  for (const car of data.cars) {
    if (car.availability==='Kommende' || needs.fuel && car.fuel!==needs.fuel || needs.awd && car.drive!=='Firehjulstrekk') continue;
    if (needs.range && car.fuel!=='Elbil' && car.fuel!=='Ladbar hybrid') continue;
    const {value:price,verified} = marketPrice(car,data.offers,date);
    if (needs.verified && !verified) continue;
    if (price!==null && needs.price && price>needs.price) continue;

    if (required.some(key=>numeric(car[key]) && car[key]<needs[key])) continue;
    const missing = required.filter(key=>!numeric(car[key]));
    if (!numeric(price) || (needs.price && !verified)) missing.push('price');
    if (car.availability==='Avklar med forhandler') missing.push('availability');
    const item = {car,price,missing};
    results[missing.length ? 'uncertain' : 'confirmed'].push(item);
  }
  return results;
}

const buyerModel = ({car}) => car.brand + ' ' + car.model;

export function buyerMatches(data,values,date=today()) {
  const needs = buyerCriteria(values);
  const results = matchingBuyerVariants(data,needs,date);
  const key = priorityValue[needs.priority];
  const compare = (a,b) => {
    const av = a.price==null && needs.priority==='price' ? -Infinity : key(a)??-Infinity;
    const bv = b.price==null && needs.priority==='price' ? -Infinity : key(b)??-Infinity;
    if (av!==bv) return bv-av;
    if (a.price!==b.price) return (a.price??Infinity)-(b.price??Infinity);
    return carTitle(a.car).localeCompare(carTitle(b.car),'nb') || a.car.id.localeCompare(b.car.id);
  };
  const seen = new Set();
  for (const group of Object.values(results)) {
    group.sort(compare);
    for (let i=0;i<group.length;) {
      const model = buyerModel(group[i]);
      if (seen.has(model)) group.splice(i,1);
      else { seen.add(model);i++; }
    }
  }
  return results;
}

const adjustmentText = {
  price:value=>value ? 'Øk budsjettet til ' + nok(value) : 'Fjern maksprisen',
  range:value=>value ? 'Tillat fra ' + measure(value,'km WLTP') : 'Fjern kravet til rekkevidde',
  boot:value=>value ? 'Tillat fra ' + measure(value,'l bagasje') : 'Fjern kravet til bagasjeplass',
  tow:value=>value ? 'Tillat fra ' + measure(value,'kg hengervekt') : 'Fjern kravet til hengervekt',
  seats:value=>value ? 'Tillat fra ' + measure(value,'seter') : 'Fjern kravet til seter',
  fuel:()=> 'Tillat alle drivstofftyper',
  awd:()=> 'Tillat andre drivhjul',
  verified:()=> 'Tillat priser som må bekreftes'
};

export function buyerAdjustments(data,values,date=today()) {
  const needs = buyerCriteria(values);
  return Object.keys(adjustmentText).flatMap(key=>{
    if (!needs[key]) return [];
    const next = {...needs};
    delete next[key];
    const initial = matchingBuyerVariants(data,key==='price' ? {...next,verified:true} : next,date);
    const bounds = initial.confirmed.map(item=>key==='price' ? item.price : item.car[key]).filter(numeric);
    const value = key==='price' && bounds.length ? Math.ceil(Math.min(...bounds)) :
      limits[key] && bounds.length ? Math.floor(Math.max(...bounds)) : null;
    if (value>0) next[key]=value;
    const matches = matchingBuyerVariants(data,next,date);
    const count = new Set(matches.confirmed.map(buyerModel)).size;
    const uncertain = key==='verified' && !count ? new Set(matches.uncertain.map(buyerModel)).size : 0;
    const distance = value ? Math.abs(value-needs[key])/needs[key] : 1;
    return count || uncertain ? [{key,value,count,uncertain,distance,label:adjustmentText[key](value)}] : [];
  }).sort((a,b)=>Number(!a.count)-Number(!b.count) || a.distance-b.distance || b.count-a.count).slice(0,3);
}

export function buyerCatalogLink(values) {
  const {awd,priority,verified,...requirements} = buyerCriteria(values);
  const query = new URLSearchParams(requirements);
  if (awd) query.set('drive','Firehjulstrekk');
  if (verified) query.set('verified','1');
  if (priority==='price'||priority==='range') query.set('sort',priority);
  return '/biler/?'+query;
}

export function financingQuote(terms,{minDeposit=0,requiresLoan=false}={}) {
  const minimum = Math.ceil(terms.price*minDeposit/100);
  if (terms.deposit<minimum) return {minimum};
  if (requiresLoan && terms.deposit===terms.price) return {needsLoan:true};
  const result = loan({...terms,setup:terms.setup??0,monthlyFee:terms.monthlyFee??0});
  if (!result) return {};
  return {
    ...result,
    missingFees:result.principal>0 && (terms.setup==null || terms.monthlyFee==null)
  };
}

export const maxPurchaseAddition = 1000000;

function purchaseAmount(value) {
  if (value == null || value === '') return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount >= 0 && amount <= maxPurchaseAddition ? amount : null;
}

export function purchaseSelection(car, fields) {
  const requested = new Set(fields.getAll('utstyr'));
  const equipment = (car.equipment || []).filter(item =>
    item.status === 'extra' && Number.isFinite(item.price) && requested.has(item.id));
  const extras = equipment.reduce((sum,item)=>sum+item.price,0);
  const additional = purchaseAmount(fields.get('tillegg'));
  const delivery = purchaseAmount(fields.get('levering'));
  return {equipment,extras,additional,delivery,added:extras+(additional??0)+(delivery??0)};
}

export function writePurchaseSelection(query,selection) {
  for (const name of ['utstyr','tillegg','levering']) query.delete(name);
  for (const item of selection.equipment) query.append('utstyr',item.id);
  if (selection.additional != null) query.set('tillegg',selection.additional);
  if (selection.delivery != null) query.set('levering',selection.delivery);
}

export function purchaseLoanLink(car,offer,selection) {
  const query = new URLSearchParams({bil:car.id});
  if (offer) query.set('tilbud',offer.id);
  writePurchaseSelection(query,selection);
  return '/finansiering/?'+query;
}

export function purchaseOwnershipLink(car,selection) {
  const query = new URLSearchParams({biler:car.id});
  if (selection?.added > 0) writePurchaseSelection(query,selection);
  return '/eierkostnad/?'+query;
}

export function priceWithAdditions(price,selection) {
  return price == null ? null : price+selection.added;
}

export function campaignPreview(offer,base,selection) {
  const price = priceWithAdditions(offer?.financePrice ?? base,selection);
  if (!offer || price == null) return null;
  const deposit = Math.min(price,Math.max(50000,Math.ceil(price*offer.minDeposit/100)));
  const quote = financingQuote({price,deposit,years:offer.loanYears,rate:offer.afterRate,
    introRate:offer.rate,introMonths:offer.months,setup:offer.setup,monthlyFee:offer.monthlyFee,
    setupFinanced:offer.setupFinanced===true},{minDeposit:offer.minDeposit,requiresLoan:true});
  return quote.phases?.length ? {price,deposit,quote} : null;
}

export const defaultCostSettings = Object.freeze({
  years:5, annualKm:12000, depositPercent:20, rate:6.5, termYears:5, setup:0, monthlyFee:0, otherAnnual:0,
  electricityPrice:2, chargeAwayPercent:20, awayElectricityPrice:5, fuelPrice:22
});

export const ownershipAmountLabels = Object.freeze({
  monthly:'Eierkostnad per måned',
  monthlyPayments:'Ut av konto per måned i starten',
  cashAtPurchase:'Betales ved kjøp'
});

export function defaultOwnershipCar(car) {
  const electric = car.fuel==='Elbil';
  const plugIn = car.fuel==='Ladbar hybrid';
  return {
    resalePercent:50, insuranceAnnual:10000, serviceAnnual:5000,
    powerShare:electric ? 100 : plugIn ? 50 : 0,
    energyUse:electric ? car.energyUse : null,
    fuelUse:electric || plugIn ? null : car.fuelUse
  };
}

export function ownershipDeposit(settings,price) {
  const tradeIn = Math.min(price,settings.tradeIn ?? 0);
  const cashDeposit = Math.min(price-tradeIn,settings.depositCash ?? price*settings.depositPercent/100);
  return {tradeIn,cashDeposit,deposit:cashDeposit+tradeIn};
}

function loanDuringOwnership(financing,years,setup,monthlyFee,setupFinanced) {
  const term = financing.phases.reduce((sum,phase)=>sum+phase.months,0);
  const months = Math.min(years*12,term);
  let elapsed = 0;
  let debt = financing.principal;
  let interest = 0;
  let installments = 0;
  for (const phase of financing.phases) {
    const applied = Math.min(phase.months,months-elapsed);
    for (let month=0;month<applied;month++) {
      const charge = debt*phase.rate/1200;
      interest += charge;
      debt = Math.max(0,debt+charge-(phase.amount-monthlyFee));
    }
    installments += phase.amount*applied;
    elapsed += applied;
  }
  const fees = months > 0 ? setup+monthlyFee*months : 0;
  const upfrontFee = financing.principal && !setupFinanced ? setup : 0;
  const remainingDebt = months === term ? 0 : debt;
  return {remainingDebt,interest,fees,upfrontFee,paid:installments+upfrontFee};
}

export function ownershipLoanOptions(settings, ordinaryPrice, offer, campaignPrice) {
  const calculate = (price,promotion) => {
    const years = promotion ? promotion.loanYears : settings.termYears;
    if (!numeric(price) || price<=0) return {issue:'price'};
    if (!Number.isInteger(years) || years<=0) return {price,issue:'term'};
    const {deposit} = ownershipDeposit(settings,price);
    const minimum = price*(promotion?.minDeposit ?? 0)/100;
    if (deposit<minimum) return {price,years,deposit,minimum,issue:'equity'};
    const setup = promotion ? promotion.setup : settings.setup;
    const monthlyFee = promotion ? promotion.monthlyFee : settings.monthlyFee;
    const setupFinanced = promotion?.setupFinanced === true;
    const quote = financingQuote({
      price,deposit,years,rate:promotion ? promotion.afterRate : settings.rate,
      introRate:promotion?.rate,introMonths:promotion?.months ?? 0,
      setup,monthlyFee,setupFinanced
    },{requiresLoan:Boolean(promotion)});
    const period = quote.phases && Number.isInteger(settings.years) && settings.years>0
      ? loanDuringOwnership(quote,settings.years,setup??0,monthlyFee??0,setupFinanced) : null;
    const paid = period ? deposit+period.paid : null;
    return {price,years,deposit,quote,period:period && {
      paid,remainingDebt:period.remainingDebt,settlementTotal:paid+period.remainingDebt
    },issue:quote.needsLoan ? 'cash' : quote.phases ? '' : 'terms'};
  };
  return {standard:calculate(ordinaryPrice,null),campaign:calculate(campaignPrice,offer)};
}

export function ownershipCost(settings,car) {
  const {years,annualKm,electricityPrice,fuelPrice,depositPercent,termYears,rate,setup,monthlyFee,otherAnnual} = settings;
  const {chargeAwayPercent=0,awayElectricityPrice,tradeIn:tradeInInput} = settings;
  const {price,resalePercent,powerShare,energyUse,fuelUse,insuranceAnnual,serviceAnnual} = car;
  const valid = values=>values.every(value=>numeric(value) && value>=0);
  if (!valid([years,annualKm,fuelPrice,depositPercent,termYears,rate,setup,monthlyFee,otherAnnual,price,resalePercent,powerShare,insuranceAnnual,serviceAnnual,tradeInInput ?? 0,settings.depositCash ?? 0])
    || !Number.isInteger(years) || years<1 || years>15 || !Number.isInteger(termYears) || termYears<1 || termYears>15
    || powerShare>100 || resalePercent>100 || depositPercent>100 || rate>50 || price<=0) return null;
  const electricKm = annualKm*powerShare/100;
  const fuelKm = annualKm-electricKm;
  if (electricKm>0 && (!valid([energyUse,electricityPrice,chargeAwayPercent]) || chargeAwayPercent>100 || chargeAwayPercent>0 && !valid([awayElectricityPrice]))
    || fuelKm>0 && !valid([fuelUse])) return null;

  const promotion = car.promotion;
  const {cashDeposit,deposit,tradeIn} = ownershipDeposit(settings,price);
  if (promotion && (deposit>=price || deposit<price*promotion.minDeposit/100)) return null;
  const term = promotion && Number.isInteger(promotion.loanYears) ? promotion.loanYears : termYears;
  const initialFee = promotion ? (promotion.setup??0) : setup;
  const monthlyCharge = promotion ? (promotion.monthlyFee??0) : monthlyFee;
  const financing = loan({
    price,deposit,years:term,rate:promotion?.afterRate ?? rate,setup:initialFee,monthlyFee:monthlyCharge,
    introRate:promotion?.rate,introMonths:promotion?.months ?? 0,setupFinanced:promotion?.setupFinanced ?? false
  });
  if (!financing) return null;
  const horizon = 12*years;
  const {remainingDebt,interest,fees,upfrontFee} = loanDuringOwnership(financing,years,initialFee,monthlyCharge,promotion?.setupFinanced);

  const resale = price*resalePercent/100;
  const depreciation = price-resale;
  const electricUnitCost = chargeAwayPercent>0
    ? electricityPrice*(100-chargeAwayPercent)/100+awayElectricityPrice*chargeAwayPercent/100 : electricityPrice;
  const yearElectricity = electricKm>0 ? electricKm/100*energyUse*electricUnitCost : 0;
  const yearEnergy = yearElectricity+fuelKm/100*(fuelUse??0)*fuelPrice;
  const annualRunning = yearEnergy+insuranceAnnual+serviceAnnual+otherAnnual;
  const total = depreciation+interest+fees+annualRunning*years;
  const loanMonthly = financing.phases[0]?.amount ?? 0;
  const loanLater = financing.phases[1]?.amount ?? null;
  const monthlyRunning = annualRunning/12;
  return {price,resale,depreciation,interest,fees,energy:yearEnergy*years,insurance:insuranceAnnual*years,
    service:serviceAnnual*years,other:otherAnnual*years,total,monthly:total/horizon,
    loanMonthly,loanLater,monthlyRunning,remainingDebt,deposit,tradeIn,financed:financing.principal,
    cashAtPurchase:cashDeposit+upfrontFee,
    monthlyPayments:loanMonthly+monthlyRunning,
    monthlyPaymentsLater:loanLater==null?null:loanLater+monthlyRunning,
    missingFees:Boolean(promotion && (promotion.setup==null || promotion.monthlyFee==null))};
}
