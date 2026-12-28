import { carOffers, marketPrice, priceEvidence, priceProvenance, today } from '../../public/core.js';
import { ownershipCost } from '../../public/purchase.js';

export const defaultCostSettings = {
  years:5,annualKm:12000,depositPercent:20,rate:6.5,termYears:5,setup:0,monthlyFee:0,otherAnnual:0,
  electricityPrice:2,chargeAwayPercent:20,awayElectricityPrice:5,fuelPrice:22
};

export const campaignOffers = (catalog, car) => carOffers(catalog,car.id).filter(offer=>offer.kind==='Rente');
export const currentQuote = note => note?.price && (!note.until || note.until >= today()) ? note : null;

export const scenarioOptions = [
  {id:'favorable',label:'Gunstig',resale:5,rate:-1,energy:0.8},
  {id:'expected',label:'Forventet',resale:0,rate:0,energy:1},
  {id:'cautious',label:'Forsiktig',resale:-5,rate:1,energy:1.2}
];

export function ownershipScenarios(settings, car) {
  const limit = (value,max) => Math.min(max,Math.max(0,value));
  const scaled = (value,factor) => value == null ? value : value*factor;
  return scenarioOptions.map(scenario=>{
    const {rate,resale,energy} = scenario;
    const values = {...settings,rate:limit(settings.rate+rate,50),
      electricityPrice:scaled(settings.electricityPrice,energy),
      awayElectricityPrice:scaled(settings.awayElectricityPrice,energy),
      fuelPrice:scaled(settings.fuelPrice,energy)};
    const inputs = {...car,resalePercent:limit(car.resalePercent+resale,100),
      promotion:car.promotion ? {...car.promotion,afterRate:limit(car.promotion.afterRate+rate,50)} : null};
    return {...scenario,estimate:ownershipCost(values,inputs),settings:values,inputs};
  });
}

export function ownershipInputs(catalog, car, quote, saved = {}, offerId, preferQuote = true) {
  const promotion = campaignOffers(catalog,car).find(offer=>offer.id===(offerId ?? saved.offerId));
  const market = marketPrice(car,catalog.offers);
  const base = promotion ? promotion.financePrice ?? market.value : market.value;
  const keepPrice = offerId === undefined && (!saved.offerId || Boolean(promotion)) && (!saved.useQuote || quote);
  const useQuote = Boolean(!promotion && quote && (saved.useQuote || !Object.hasOwn(saved,'price')) && preferQuote);
  const price = useQuote ? quote.price : keepPrice && Object.hasOwn(saved,'price') ? saved.price : base;
  const electric = car.fuel === 'Elbil';
  const plugIn = car.fuel === 'Ladbar hybrid';
  return {
    resalePercent:50,insuranceAnnual:10000,serviceAnnual:5000,powerShare:electric ? 100 : plugIn ? 50 : 0,
    energyUse:electric ? car.energyUse : null,fuelUse:electric || plugIn ? null : car.fuelUse,
    ...saved,price,base,promotion,useQuote,market,
    campaignSetup:keepPrice && Object.hasOwn(saved,'campaignSetup') ? saved.campaignSetup : promotion?.setup,
    campaignFee:keepPrice && Object.hasOwn(saved,'campaignFee') ? saved.campaignFee : promotion?.monthlyFee
  };
}

export function ownershipPriceInfo(price, inputs, quote, useQuote) {
  if (useQuote && quote && price === quote.price) return {confirmed:true,label:'Ditt skriftlige forhandlertilbud'};
  if (price !== inputs.base) return {confirmed:false,label:'Din oppgitte pris'};
  if (inputs.promotion) {
    const evidence = priceEvidence(inputs.promotion);
    return {confirmed:inputs.promotion.financePrice != null && evidence.verified,
      label:inputs.promotion.financePrice != null ? priceProvenance({value:price,...evidence}) : 'Kampanjens kjøpspris må bekreftes'};
  }
  return {confirmed:inputs.market.verified,label:priceProvenance(inputs.market)};
}
