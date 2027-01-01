import { carOffers, marketPrice, priceEvidence, priceProvenance, today } from '../../public/core.js';
import { defaultOwnershipCar, ownershipCost } from '../../public/purchase.js';
import { quoteTotal } from './logic.js';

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

export function ownershipInputs(catalog, car, quote, saved = {}, offerId = saved.offerId ?? '') {
  const promotion = campaignOffers(catalog,car).find(offer=>offer.id===offerId);
  const key = promotion?.id ?? '';
  const values = saved.loanInputs?.[key] ?? (key===(saved.offerId ?? '') ? saved : {});
  const market = marketPrice(car,catalog.offers);
  const base = promotion ? promotion.financePrice ?? market.value : market.value;
  const useQuote = Boolean(!promotion && quote && (values.useQuote || !Object.hasOwn(values,'price')));
  const price = useQuote ? quoteTotal(quote) : Object.hasOwn(values,'price') && !values.useQuote ? values.price : base;
  return {
    ...defaultOwnershipCar(car),
    ...saved,price,base,promotion,useQuote,market,quoteId:values.quoteId ?? '',
    campaignSetup:promotion && Object.hasOwn(values,'campaignSetup') ? values.campaignSetup : promotion?.setup,
    campaignFee:promotion && Object.hasOwn(values,'campaignFee') ? values.campaignFee : promotion?.monthlyFee
  };
}

export function ownershipPriceInfo(price, inputs, quote, useQuote) {
  if (useQuote && quote && price === quoteTotal(quote)) return {confirmed:true,label:'Ditt skriftlige forhandlertilbud'};
  if (price !== inputs.base) return {confirmed:false,label:'Din oppgitte pris'};
  if (inputs.promotion) {
    const evidence = priceEvidence(inputs.promotion);
    return {confirmed:inputs.promotion.financePrice != null && evidence.verified,
      label:inputs.promotion.financePrice != null ? priceProvenance({value:price,...evidence}) : 'Kampanjens kjøpspris må bekreftes'};
  }
  return {confirmed:inputs.market.verified,label:priceProvenance(inputs.market)};
}
