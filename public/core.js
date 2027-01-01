import { measuredWinterRange } from './winter-data.js';

export const carsPath = '/biler/';
export const comparisonLimit = 3;
export const pageSize = 12;
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function catalogPage(value,total) {
  const page = Number(value);
  return Number.isSafeInteger(page) ? Math.max(1,Math.min(page,Math.ceil(total/pageSize))) : 1;
}

export const catalogHighlights = {
  price:'Pris',range:'Rekkevidde (WLTP)',winter:'Målt vinterrekkevidde',charge:'Ladetid 10–80 %',
  boot:'Bagasjerom',tow:'Tilhengervekt',seats:'Seter',service:'Serviceintervall'
};
export const catalogSorts = {
  featured:'Anbefalt',price:'Laveste pris','price-desc':'Høyeste pris',range:'Lengst rekkevidde',
  charge:'Kortest ladetid (10–80 %)',boot:'Størst bagasjerom',tow:'Høyest tilhengervekt',
  serviceMonths:'Lengst mellom service (tid)',serviceKm:'Lengst mellom service (km)',name:'Merke A–Å'
};
export const servicePlans = ['Fast intervall','Etter serviceindikator','Etter vedlikeholdsplan'];
export const unknownServicePlan = 'Ikke bekreftet';
export const serviceFilterKeys = ['serviceMonths','serviceKm','servicePlan'];
export const hasServiceFilters = filters => serviceFilterKeys.some(key=>Boolean(filters[key]));
export const resultHighlight = filters => filters.highlight ||
  (hasServiceFilters(filters) || ['serviceMonths','serviceKm'].includes(filters.sort) ? 'service' : '');
export const servicePlanFor = car => car.servicePlan ||
  (car.serviceMonths > 0 || car.serviceKm > 0 ? 'Fast intervall' : unknownServicePlan);
const kroner = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 });
const numbers = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 2 });
const dates = new Intl.DateTimeFormat('nb-NO', { dateStyle: 'long', timeZone: 'UTC' });
const osloDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' });
export const nok = value => value == null ? '–' : kroner.format(value) + ' kr';
export const decimal = value => value == null ? '–' : numbers.format(value);
export const pct = value => value == null ? '–' : decimal(value) + ' %';
export const measure = (value, unit) => value == null ? '–' : decimal(value) + ' ' + unit;
export function serviceIntervalLabel(car) {
  const intervals = [];
  if (car.serviceMonths > 0) intervals.push(measure(car.serviceMonths,'mnd.'));
  if (car.serviceKm > 0) intervals.push(measure(car.serviceKm,'km'));
  return intervals.join(' eller ') || servicePlanFor(car);
}

export function serviceFilterLabel(key,value) {
  if (!value) return '';
  if (key==='serviceMonths') return 'Service fra ' + measure(Number(value),'mnd.');
  if (key==='serviceKm') return 'Service fra ' + measure(Number(value),'km');
  if (key==='servicePlan') return 'Service · ' + value;
  return '';
}
export const dateLabel = value => dates.format(new Date(value + 'T12:00:00Z'));
export const today = () => osloDay.format(new Date());
export const carTitle = car => car.model.toLowerCase().startsWith(car.brand.toLowerCase()) || car.model === 'S5 EV' ? car.model.replace(/^S5 EV$/, 'MGS5 EV') : car.brand + ' ' + car.model;
export const carHref = id => carsPath + id + '/';
export const articleHref = id => '/nyheter/' + id + '/';
export const isActive = (offer, date = today()) => offer.archived!==true && offer.start<=date && date<=offer.end;
const offerIndex = new WeakMap();
function activeByCar(offers, date) {
  const cached = offerIndex.get(offers);
  if (cached?.date === date) return cached.groups;
  const groups = new Map();
  for (const offer of offers) {
    if (!isActive(offer,date)) continue;
    if (!groups.has(offer.car)) groups.set(offer.car,[]);
    groups.get(offer.car).push(offer);
  }
  offerIndex.set(offers,{date,groups});
  return groups;
}
export const carOffers = (data, id, date = today()) => activeByCar(data.offers,date).get(id) ?? [];
export const normalize = value => String(value).toLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '').replaceAll('ø','o').replaceAll('æ','ae');
export const searchKey = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu,'');
export const unique = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'nb'));

export function garageClearance(car, { length, width }) {
  const remaining = (space, dimension) => Number.isFinite(space) && space>0 && Number.isFinite(dimension)
    ? (Math.round(space*10)-dimension)/10 : null;
  return { length:remaining(length,car.lengthMm), width:remaining(width,car.mirrorWidthMm) };
}

export function priceEvidence(item, date = today()) {
  const age = (Date.parse(date) - Date.parse(item.checked)) / 86400000;
  const verified = item.verified === true && age >= 0 && age <= 30;
  return {checked:item.checked,source:item.source,verified,stale:item.verified === true && age > 30};
}

export function marketPrice(car, offers, date = today()) {
  const offer = activeByCar(offers,date).get(car.id)?.find(item => item.kind === 'Pris');
  if (offer) return { value: offer.price, label: 'Kampanjepris', ...priceEvidence(offer,date) };
  const expired = car.priceUntil && car.priceUntil < date;
  return {value:expired ? null : car.price, label:expired ? 'Ny pris avventes' : car.priceType,
    ...priceEvidence(car,date), ...(expired ? {verified:false,stale:false} : {})};
}

export const priceStatus = price => price.value==null ? 'Ny pris avventes' : price.verified
  ? 'Sjekket hos bilmerket' : price.stale ? 'Over 30 dager siden prissjekk' : 'Pris må bekreftes';
export const priceProvenance = price => priceStatus(price) +
  (/^\d{4}-\d{2}-\d{2}$/.test(price.checked) && Number.isFinite(Date.parse(price.checked)) ? ' · ' + dateLabel(price.checked) : '');

export function comparisonPriceNote(cars, prices) {
  if (cars.length < 2) return '';
  const missing = cars.filter(car=>!prices.get(car.id)?.verified || !Number.isFinite(prices.get(car.id).value));
  return missing.length ? 'Prisforskjellen vises når alle prisene er bekreftet. Sjekk pris for '+
    new Intl.ListFormat('nb-NO').format(missing.map(car=>carTitle(car)+' '+car.trim))+'.' : '';
}

export function comparisonFacts(cars, prices) {
  if (cars.length < 2) return [];
  const allElectric = cars.every(car=>car.fuel==='Elbil');
  const comparableRange = allElectric || cars.every(car=>car.fuel==='Ladbar hybrid');
  const metrics = [
    ['Kjøpspris',car=>prices.get(car.id)?.verified ? prices.get(car.id).value : null,nok,1,'lavere pris'],
    ...(comparableRange ? [['Rekkevidde (WLTP)',car=>car.range,value=>measure(value,'km'),-1,'lengre rekkevidde']] : []),
    ['Bagasjerom',car=>car.boot,value=>measure(value,'l'),-1,'mer plass'],
    ['Tilhenger med brems',car=>car.tow,value=>measure(value,'kg'),-1,'mer hengervekt'],
    ...(allElectric ? [['Oppgitt ladetid (10–80 %)',car=>car.chargeMinutes,value=>measure(value,'min'),1,'kortere ladetid']] : [])
  ];
  return metrics.flatMap(([label,read,format,direction,phrase])=>{
    const values = cars.map(car=>({car,value:read(car)}));
    if (values.some(({value})=>!Number.isFinite(value))) return [];
    const [first,second] = [...values].sort((a,b)=>direction*(a.value-b.value));
    if (first.value===second.value) return [];
    return [{label,car:first.car,values:values.map(item=>({...item,formatted:format(item.value)})),difference:format(Math.abs(first.value-second.value))+' '+phrase+
      (cars.length===3 ? ' enn neste' : '')}];
  });
}

export function catalogReview(data,date=today()) {
  const dateOffset = days => new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);
  const olderThan=dateOffset(-30);
  const endingSoon=dateOffset(21);
  const liveOffers=data.offers.filter(offer=>isActive(offer,date));
  const expired=car=>car.priceUntil && car.priceUntil<date;
  const cars=data.cars.filter(car=>!car.verified || car.checked<olderThan || expired(car));
  const offers=liveOffers.filter(offer=>!offer.verified || offer.checked<olderThan || offer.end<=endingSoon);
  return {cars,offers,liveOffers};
}

// Merketilhørighet i den norske oversikten, uavhengig av fabrikkland.
export const chineseBrands = new Set(['Aito','AVATR','BYD','Changan','Denza','Dongfeng','Exlantix','Firefly','GAC','Hongqi','JAC','JAECOO','Leapmotor','Li Auto','Maxus','MG','MHERO','NIO','OMODA','Seres','Voyah','XPENG','Zeekr']);

export const priceRangeError = 'Minstepris kan ikke være høyere enn makspris.';
export const invalidPriceRange = ({priceMin,price}) => Number(priceMin)>0 && Number(price)>0 && Number(priceMin)>Number(price);

export function catalogFilters(values) {
  return Object.fromEntries(Object.entries(values).filter(([key,value])=>{
    if (key==='highlight') return Object.hasOwn(catalogHighlights,value);
    if (key==='servicePlan') return [...servicePlans,unknownServicePlan].includes(value);
    if (key==='serviceMonths' || key==='serviceKm') {
      return /^\d{1,7}$/.test(value) && Number(value)>0 && Number(value)<=(key==='serviceMonths' ? 120 : 1000000);
    }
    if (['price','priceMin','range','winterRange','tow','boot','seats'].includes(key)) return /^\d{1,8}$/.test(value) && Number(value)>0;
    return ['q','brand','china','body','fuel','drive','availability','offer','rate','saved','verified','estimate','sort','show'].includes(key) && typeof value==='string' && value.length<=160 && value!=='';
  }));
}

const searchIndex = new WeakMap();
function searchRecords(data,date) {
  const cached = searchIndex.get(data);
  if (cached?.date === date) return cached.records;
  const offers = activeByCar(data.offers,date);
  const records = data.cars.map(car => {
    const searchable = [carTitle(car),car.brand,car.trim,car.body,car.fuel,car.drive];
    if (chineseBrands.has(car.brand)) searchable.push('Kina','kinesiske elbiler');
    const {value:price,verified} = marketPrice(car,data.offers,date);
    const active = offers.get(car.id);
    return {car,price,verified,hasOffer:Boolean(active),hasRate:active?.some(offer=>offer.kind==='Rente'),
      haystack:searchable.map(searchKey), words:new Set(searchable.flatMap(value=>normalize(value).split(/[^\p{L}\p{N}]+/u)))};
  });
  searchIndex.set(data,{date,records});
  return records;
}

export function findCars(data, filters, fav = [], date = today()) {
  const query = normalize(filters.q || '').trim().split(/[\s/]+/).map(searchKey).filter(Boolean).map(term=>term==='vw' ? 'volkswagen' : term);
  const joinedQuery = query.join('');
  const priced = searchRecords(data,date);
  const min = filters.priceMin ? Number(filters.priceMin) : 0;
  const max = filters.price ? Number(filters.price) : Infinity;
  const priceBound = min > 0 || max !== Infinity;
  const minRange = Number(filters.range || 0);
  const minWinterRange = Number(filters.winterRange || 0);
  const minTow = Number(filters.tow || 0);
  const minSeats = Number(filters.seats || 0);
  const minBoot = Number(filters.boot || 0);
  const minServiceMonths = Number(filters.serviceMonths || 0);
  const minServiceKm = Number(filters.serviceKm || 0);
  const result = priced.filter(({car,price,verified,hasOffer,hasRate,haystack,words}) => {
    const matchesTerm = term => /^\d$/.test(term)
      ? words.has(term)
      : haystack.some(value=>value.includes(term));
    return (haystack.some(value => value.includes(joinedQuery)) || query.every(matchesTerm))
      && (!filters.china || car.fuel==='Elbil' && chineseBrands.has(car.brand))
      && (!filters.brand || car.brand === filters.brand)
      && (!filters.body || car.body === filters.body)
      && (!filters.fuel || car.fuel === filters.fuel)
      && (!filters.drive || car.drive === filters.drive)
      && (!priceBound || price != null && price >= min && price <= max && (verified || filters.estimate === '1'))
      && (!minRange || car.range != null && car.range >= minRange)
      && (!minWinterRange || measuredWinterRange(car.id) >= minWinterRange)
      && (!minSeats || car.seats >= minSeats)
      && (!minTow || car.tow >= minTow)
      && (!minBoot || car.boot >= minBoot)
      && (!minServiceMonths || Number.isFinite(car.serviceMonths) && car.serviceMonths >= minServiceMonths)
      && (!minServiceKm || Number.isFinite(car.serviceKm) && car.serviceKm >= minServiceKm)
      && (!filters.servicePlan || servicePlanFor(car)===filters.servicePlan)
      && (!filters.offer || hasOffer)
      && (!filters.rate || hasRate)
      && (!filters.verified || verified)
      && (!filters.availability || (filters.availability === 'I salg'
        ? ['Oppført for salg','Lagerbil'].includes(car.availability) : car.availability === filters.availability))
      && (!filters.saved || fav.includes(car.id));
  });
  const ascendingPrice = (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity);
  const sort = {
    price: ascendingPrice,
    'price-desc': (a,b) => (b.price ?? -1) - (a.price ?? -1),
    range: (a,b) => (b.car.range ?? -1) - (a.car.range ?? -1),
    charge: (a,b) => (a.car.chargeMinutes ?? Infinity) - (b.car.chargeMinutes ?? Infinity),
    boot: (a,b) => (b.car.boot ?? -1) - (a.car.boot ?? -1),
    tow: (a,b) => (b.car.tow ?? -1) - (a.car.tow ?? -1),
    serviceMonths: (a,b) => (b.car.serviceMonths ?? 0) - (a.car.serviceMonths ?? 0),
    serviceKm: (a,b) => (b.car.serviceKm ?? 0) - (a.car.serviceKm ?? 0),
    name: (a,b) => carTitle(a.car).localeCompare(carTitle(b.car), 'nb'),
    featured: (a,b) => (a.car.featured ?? Infinity) - (b.car.featured ?? Infinity) || (Number(b.verified) - Number(a.verified)) || ascendingPrice(a,b)
  };
  const order = sort[Object.hasOwn(sort,filters.sort) ? filters.sort : 'featured'];
  result.sort((a,b) => (priceBound ? Number(b.verified)-Number(a.verified) : 0)
    || order(a,b) || a.car.id.localeCompare(b.car.id));
  return result.map(({car}) => car);
}

export function listResults(data, filters, favorites = [], date = today()) {
  const variants = findCars(data,filters,favorites,date);
  const models = new Map();
  for (const car of variants) {
    const key = car.brand+' '+car.model;
    if (!models.has(key)) models.set(key,car);
  }
  const byModel = filters.show==='models' || !filters.show && !filters.saved && !filters.rate && !filters.offer;
  return {cars:byModel?[...models.values()]:variants,variantCount:variants.length,modelCount:models.size,byModel};
}

function monthlyPayment(balance, annualRate, months) {
  if (!balance || !months) return 0;
  const rate = annualRate / 1200;
  return rate === 0 ? balance / months : balance * rate / -Math.expm1(-months * Math.log1p(rate));
}

export function loan({ price, deposit, years, rate, introRate = null, introMonths = 0, setup = 0, monthlyFee = 0, setupFinanced = false }) {
  const values = [price, deposit, years, rate, introMonths, setup, monthlyFee, introRate ?? 0];
  if (values.some(v => !Number.isFinite(v) || v < 0) || deposit > price || !Number.isInteger(years * 12) || years <= 0 || !Number.isInteger(introMonths)) return null;
  if (price === deposit) return { phases: [], principal: 0, expense: 0, total: price, regular: 0 };
  const principal = price - deposit + (setupFinanced ? setup : 0);
  const months = years * 12;
  const firstMonths = introRate == null ? 0 : Math.min(months, introMonths);
  const regular = monthlyPayment(principal, rate, months) + monthlyFee;
  let balance = principal;
  let paid = setupFinanced ? 0 : setup;
  const phases = [];
  if (firstMonths > 0) {
    const interest = introRate / 1200;
    const amount = monthlyPayment(balance, introRate, months);
    for (let i = 0; i < firstMonths; i++) balance = Math.max(0, balance * (1 + interest) - amount);
    paid += (amount + monthlyFee) * firstMonths;
    phases.push({ months: firstMonths, rate: introRate, amount: amount + monthlyFee });
  }
  if (months > firstMonths) {
    const amount = monthlyPayment(balance, rate, months - firstMonths) + monthlyFee;
    paid += amount * (months - firstMonths);
    phases.push({ months: months - firstMonths, rate, amount });
  }
  return { phases, principal, expense: Math.max(0,paid - (price - deposit)), total: deposit + paid, regular };
}
