import { carTitle, listResults, marketPrice, searchKey, today } from '../../public/core.js';
import { buyerCriteria } from '../../public/purchase.js';
import { createBackup, driveChecklist, savedId, savedIds, savedNote, savedPriceWatches, savedQuotes } from '../../public/journey-backup.js';

export const checklist = driveChecklist;
export function normalizeNote(text, checks) {
  const note = savedNote({text,checks});
  return {text:note.text,checks:note.checks};
}

export function httpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

export const costSettingsFields = [
  'annualKm','years','depositPercent','rate','termYears','electricityPrice','fuelPrice',
  'otherAnnual','setup','monthlyFee','chargeAwayPercent','awayElectricityPrice'
];

const carCostFields = ['price','resalePercent','energyUse','fuelUse','powerShare','insuranceAnnual','serviceAnnual','campaignSetup','campaignFee'];
const costValues = (input, keys) => Object.fromEntries(keys.filter(key=>input?.[key] === null ||
  Number.isFinite(input?.[key]) && input[key] >= 0 && input[key] <= 25000000).map(key=>[key,input[key]]));

export function normalizeJourney(raw) {
  const notes = Object.create(null);
  for (const [id, item] of Object.entries(raw?.notes ?? {})) {
    if (!savedId(id) || typeof item !== 'object' || item === null) continue;
    notes[id] = savedNote(item);
  }
  const costs = Object.create(null);
  for (const [id, item] of Object.entries(raw?.costs ?? {})) {
    if (!savedId(id) || !item || typeof item !== 'object') continue;
    costs[id] = {...costValues(item,[...carCostFields,...costSettingsFields]),
      offerId:savedId(item.offerId) ? item.offerId : '',quoteId:savedId(item.quoteId) ? item.quoteId : '',useQuote:item.useQuote === true};
  }
  const base = createBackup({searches:raw?.searches},false);
  const quotes = savedQuotes(raw?.quotes);
  for (const [id,note] of Object.entries(notes)) {
    if (note.price && !Object.hasOwn(quotes,id)) {
      quotes[id] = [{id:'tidligere-tilbud',dealer:'',price:note.price,fees:null,tires:'unknown',
        tiresPrice:null,until:note.until,delivery:''}];
    }
  }
  const reminders = Object.fromEntries(Object.entries(raw?.reminders ?? {}).filter(([key,item])=>
    reminderKey(key) && savedId(item?.car) && Number.isSafeInteger(item?.at)));
  return {favorites:savedIds(raw?.favorites),compare:savedIds(raw?.compare).slice(0,3),searches:base.searches,
    criteria:buyerCriteria(raw?.criteria ?? {}),notes,quotes,reminders,priceWatches:savedPriceWatches(raw?.priceWatches),
    costs,costSettings:costValues(raw?.costSettings,costSettingsFields),
    garage:costValues(raw?.garage,['length','width'])};
}

export function modelVariants(catalog, car) {
  return catalog.cars.filter(candidate => candidate.brand === car.brand && candidate.model === car.model);
}

export function mobileResults(catalog, filters) {
  return listResults(catalog, filters);
}

export const reminderKey = value => typeof value === 'string' &&
  /^(drive|quote)\.[a-z0-9-]{1,150}(\.[a-z0-9-]{1,150})?$/.test(value);

export function nearbyFilters(data, filters, date = today()) {
  const numeric = ['price','range','boot','tow','seats'];
  const keys = [...numeric,'brand','body','fuel','drive','availability','verified','offer','rate','china'];
  return keys.flatMap(key=>{
    if (!filters[key]) return [];
    const loose = {...filters,[key]:''};
    const all = listResults(data,{...loose,show:'variants'},[],date).cars;
    if (!all.length) return [];
    if (!numeric.includes(key)) {
      return [{key,value:'',count:listResults(data,loose,[],date).cars.length,change:1}];
    }
    const values = all.map(car=>{
      if (key !== 'price') return car[key];
      const price = marketPrice(car,data.offers,date);
      return (price.verified || filters.estimate === '1') ? price.value : null;
    }).filter(value=>Number.isFinite(value) && value>0);
    if (!values.length) return [];
    const value = key === 'price' ? Math.min(...values) : Math.max(...values);
    const next = {...filters,[key]:String(value)};
    const count = listResults(data,next,[],date).cars.length;
    return count ? [{key,value:String(value),count,change:Math.abs(value-Number(filters[key]))/Number(filters[key])}] : [];
  }).sort((a,b)=>a.change-b.change || b.count-a.count).slice(0,3);
}

export const quoteTotal = quote => quote.price + (quote.fees ?? 0) + (quote.tiresPrice ?? 0);
export const activeQuote = (quote, date = today()) => !quote.until || quote.until >= date;

export function priceWatch(previous, price) {
  if (!price?.verified) return previous;
  const snapshot = {value:price.value,checked:price.checked,source:price.source};
  const valid = savedPriceWatches({car:{first:snapshot,latest:snapshot}}).car;
  if (!valid || previous?.latest.checked > snapshot.checked) return previous;
  return {first:previous?.first ?? valid.first,latest:valid.latest};
}

export function sharedRoute(value, origin) {
  try {
    const url = new URL(value);
    if (!origin || url.origin !== origin || url.username || url.password) return null;
    const car = url.pathname.match(/^\/biler\/([a-z0-9-]{1,150})\/?$/)?.[1];
    if (savedId(car)) return {type:'detail',id:car};
    if (!/^\/sammenlign\/?$/.test(url.pathname)) return null;
    const ids = savedIds((url.searchParams.get('biler') ?? '').slice(0,455).split(',')).slice(0,3);
    return ids.length ? {type:'compare',ids} : null;
  } catch { return null; }
}

function oneEdit(a,b) {
  if (Math.abs(a.length-b.length)>1) return false;
  if (a.length>b.length) return oneEdit(b,a);
  let index=0;
  while (index<a.length && a[index]===b[index]) index++;
  if (a.length!==b.length) return a.slice(index)===b.slice(index+1);
  if (a.slice(index+1)===b.slice(index+1)) return true;
  return a[index]===b[index+1] && a[index+1]===b[index] && a.slice(index+2)===b.slice(index+2);
}

export function modelSuggestions(cars, query, correct = false) {
  const key=searchKey(query).replace(/^vw(?=id|golf|polo|troc)/,'volkswagen');
  if (key.length<2 || key.length>45 || correct && key.length<4) return [];
  const labels=new Map(cars.map(car=>[carTitle(car),searchKey(carTitle(car))]));
  return [...labels].filter(([,model])=>model!==key && (correct
    ? oneEdit(key,model) || model.length>key.length && oneEdit(key,model.slice(0,key.length))
    : model.startsWith(key) || key.length>=3 && model.includes(key)))
    .sort((a,b)=>Number(b[1].startsWith(key))-Number(a[1].startsWith(key)) || a[1].length-b[1].length || a[0].localeCompare(b[0],'nb'))
    .slice(0,4).map(([label])=>label);
}

const isoDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value));

export function validCatalog(value) {
  return value?.version === 1 && isoDate(value.updated)
    && (value.publishedAt === undefined || typeof value.publishedAt === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value.publishedAt) && Number.isFinite(Date.parse(value.publishedAt)))
    && Array.isArray(value.cars) && value.cars.length > 0 && value.cars.length <= 5000
    && new Set(value.cars.map(car => car?.id)).size === value.cars.length
    && value.cars.every(car => savedId(car?.id)
      && ['brand', 'model', 'trim', 'body', 'fuel', 'drive'].every(key => typeof car[key] === 'string')
      && (car.price === null || Number.isFinite(car.price)))
    && Array.isArray(value.offers) && value.offers.length <= 5000
    && value.offers.every(offer => savedId(offer?.car) && typeof offer.kind === 'string'
      && isoDate(offer.start) && isoDate(offer.end) && typeof offer.source === 'string' && (offer.kind !== 'Pris' || Number.isFinite(offer.price)));
}
