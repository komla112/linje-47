import { carTitle, loan, marketPrice, today } from './core.js';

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

export function buyerMatches(data,values,date=today()) {
  const needs = buyerCriteria(values);
  const results = {confirmed:[],uncertain:[]};
  for (const car of data.cars) {
    if (car.availability==='Kommende' || needs.fuel && car.fuel!==needs.fuel || needs.awd && car.drive!=='Firehjulstrekk') continue;
    if (needs.range && car.fuel!=='Elbil' && car.fuel!=='Ladbar hybrid') continue;
    const {value:price,verified} = marketPrice(car,data.offers,date);
    if (needs.verified && !verified) continue;
    if (price!==null && needs.price && price>needs.price) continue;

    const required = ['range','seats','boot','tow'].filter(key=>needs[key]!==undefined);
    if (required.some(key=>numeric(car[key]) && car[key]<needs[key])) continue;
    const missing = required.filter(key=>!numeric(car[key]));
    if (!numeric(price) || (needs.price && !verified)) missing.push('price');
    if (car.availability==='Avklar med forhandler') missing.push('availability');
    const item = {car,price,missing};
    results[missing.length ? 'uncertain' : 'confirmed'].push(item);
  }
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
      const model = group[i].car.brand+' '+group[i].car.model;
      if (seen.has(model)) group.splice(i,1);
      else { seen.add(model);i++; }
    }
  }
  return results;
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

export function purchaseLoanLink(car,offer,selection) {
  const query = new URLSearchParams({bil:car.id});
  if (offer) query.set('tilbud',offer.id);
  for (const item of selection.equipment) query.append('utstyr',item.id);
  if (selection.additional != null) query.set('tillegg',selection.additional);
  if (selection.delivery != null) query.set('levering',selection.delivery);
  return '/finansiering/?'+query;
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

export function ownershipCost(settings,car) {
  const {years,annualKm,electricityPrice,fuelPrice,depositPercent,termYears,rate,setup,monthlyFee,otherAnnual} = settings;
  const {chargeAwayPercent=0,awayElectricityPrice} = settings;
  const {price,resalePercent,powerShare,energyUse,fuelUse,insuranceAnnual,serviceAnnual} = car;
  const valid = values=>values.every(value=>numeric(value) && value>=0);
  if (!valid([years,annualKm,fuelPrice,depositPercent,termYears,rate,setup,monthlyFee,otherAnnual,price,resalePercent,powerShare,insuranceAnnual,serviceAnnual])
    || !Number.isInteger(years) || years<1 || years>15 || !Number.isInteger(termYears) || termYears<1 || termYears>15
    || powerShare>100 || resalePercent>100 || depositPercent>100 || rate>50 || price<=0) return null;
  const electricKm = annualKm*powerShare/100;
  const fuelKm = annualKm-electricKm;
  if (electricKm>0 && (!valid([energyUse,electricityPrice,chargeAwayPercent]) || chargeAwayPercent>100 || chargeAwayPercent>0 && !valid([awayElectricityPrice]))
    || fuelKm>0 && !valid([fuelUse])) return null;

  const promotion = car.promotion;
  if (promotion && (depositPercent===100 || depositPercent<promotion.minDeposit)) return null;
  const term = promotion && Number.isInteger(promotion.loanYears) ? promotion.loanYears : termYears;
  const initialFee = promotion ? (promotion.setup??0) : setup;
  const monthlyCharge = promotion ? (promotion.monthlyFee??0) : monthlyFee;
  const deposit = price*depositPercent/100;
  const financing = loan({
    price,deposit,years:term,rate:promotion?.afterRate ?? rate,setup:initialFee,monthlyFee:monthlyCharge,
    introRate:promotion?.rate,introMonths:promotion?.months ?? 0,setupFinanced:promotion?.setupFinanced ?? false
  });
  if (!financing) return null;
  const horizon = 12*years;
  let financedMonths = 0;
  let debt = financing.principal;
  let interest = 0;
  for (const phase of financing.phases) {
    const applied = Math.min(phase.months,horizon-financedMonths);
    for (let month=0;month<applied;month++) {
      const charge = debt*phase.rate/1200;
      interest += charge;
      debt = Math.max(0,debt+charge-(phase.amount-monthlyCharge));
    }
    financedMonths+=applied;
  }
  if (financedMonths===term*12) debt=0;
  const fees = financedMonths>0 ? initialFee+monthlyCharge*financedMonths : 0;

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
    loanMonthly,loanLater,monthlyRunning,remainingDebt:debt,deposit,
    cashAtPurchase:deposit+(financing.principal && !promotion?.setupFinanced ? initialFee : 0),
    monthlyPayments:loanMonthly+monthlyRunning,
    monthlyPaymentsLater:loanLater==null?null:loanLater+monthlyRunning,
    missingFees:Boolean(promotion && (promotion.setup==null || promotion.monthlyFee==null))};
}
