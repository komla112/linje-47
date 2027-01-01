import { carTitle, catalogFilters, catalogSorts, garageClearance, listResults, marketPrice, nok, searchKey, today } from '../../public/core.js';
import { buyerCriteria } from '../../public/purchase.js';
import { measuredWinterRange } from '../../public/winter-data.js';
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
  'annualKm','years','depositPercent','depositCash','rate','termYears','electricityPrice','fuelPrice',
  'otherAnnual','setup','monthlyFee','chargeAwayPercent','awayElectricityPrice','tradeIn'
];

const carCostFields = ['price','resalePercent','energyUse','fuelUse','powerShare','insuranceAnnual','serviceAnnual','campaignSetup','campaignFee'];
const costValues = (input, keys) => Object.fromEntries(keys.filter(key=>input?.[key] === null ||
  Number.isFinite(input?.[key]) && input[key] >= 0 && input[key] <= 25000000).map(key=>[key,input[key]]));

export function normalizeLoanInputs(values) {
  return Object.fromEntries(Object.entries(values ?? {}).filter(([id,input])=>
    (id === '' || savedId(id)) && (input?.price === null ||
      Number.isSafeInteger(input?.price) && input.price > 0 && input.price <= 75000000)
  ).slice(0,30).map(([id,input])=>[id,{
      price:input.price,...costValues(input,['campaignSetup','campaignFee']),
      useQuote:id === '' && input.useQuote === true,
      quoteId:id === '' && savedId(input.quoteId) ? input.quoteId : ''
    }]));
}

export function normalizeDrafts(values) {
  return (Array.isArray(values) ? values : []).slice(-8).flatMap(entry=>{
    if (!Array.isArray(entry)) return [];
    const [key,draft] = entry;
    const ids = typeof key === 'string' ? key.split(',') : [];
    if (!ids.length || ids.length>3 || !ids.every(savedId) || !draft?.entries || !Array.isArray(draft.cars)) return [];
    const entries = Object.fromEntries(Object.entries(draft.entries).filter(([field,value])=>
      /^(?:[a-z0-9-]{1,150})?\/[a-zA-Z]{1,45}$/.test(field) && typeof value==='string' && value.length<=150).slice(0,75));
    const cars = draft.cars.filter(item=>ids.includes(item?.id)).slice(0,3).map(item=>({
      id:item.id,open:item.open===true,useQuote:String(item.useQuote==='true'),quoteId:savedId(item.quoteId) ? item.quoteId : '',
      ...(item.loanInputs ? {loanInputs:normalizeLoanInputs(item.loanInputs)} : {})
    }));
    const deferred = savedIds(draft.deferred).filter(id=>ids.includes(id));
    return [[key,{entries,cars,open:draft.open===true,common:draft.common===true,...(deferred.length ? {deferred} : {})}]];
  });
}

export function resumableCostDrafts(drafts, byId) {
  const available = [];
  for (const [key,draft] of [...drafts].reverse()) {
    if (draft?.deferred?.length && !draft.deferred.some(id=>byId.has(id))) continue;
    const ids = new Set(key.split(','));
    const originalOrder = (draft?.cars ?? []).map(car=>car.id).filter(id=>ids.has(id));
    const ordered = [...new Set([...originalOrder,...ids])];
    const cars = ordered.map(id=>byId.get(id)).filter(Boolean);
    if (!cars.length) continue;
    const models = [...new Set(cars.map(carTitle))];
    let title = models.join(' · ');
    if (cars.length===1) title = models[0]+' · '+cars[0].trim;
    else if (models.length===1) title = models[0]+' · '+cars.length+' varianter';
    available.push({key,ids:cars.map(car=>car.id),missing:ids.size-cars.length,title});
  }
  return available;
}

export function resumableCostDraft(drafts, byId) {
  return resumableCostDrafts(drafts,byId)[0] ?? null;
}

export function keepUnavailableDraftFields(previous, visible) {
  const cars = new Map((previous?.cars ?? []).map(car=>[car.id,car]));
  const unavailable = new Set(cars.keys());
  for (const car of visible.cars) {
    cars.set(car.id,car);
    unavailable.delete(car.id);
  }
  const entries = Object.entries(previous?.entries ?? {}).filter(([field])=>unavailable.has(field.split('/')[0]));
  return {...visible,entries:{...Object.fromEntries(entries),...visible.entries},cars:[...cars.values()]};
}

export function remainingCostDraft(draft, key, savedCars) {
  if (!draft) return null;
  const deferred = key.split(',').filter(id=>!savedCars.includes(id));
  if (!deferred.length) return null;
  const entries = Object.entries(draft.entries).filter(([field])=>field.startsWith('/') || deferred.includes(field.split('/')[0]));
  return {...draft,entries:Object.fromEntries(entries),deferred};
}

export function costAnnouncement({sharedInvalid,items}) {
  if (sharedInvalid) return 'Kontroller de felles tallene.';
  return items.map(({car,estimate,quoteWarning})=>{
    const label = items.length>1 ? carTitle(car)+' '+car.trim+'. ' : '';
    if (!estimate) return label+'Beregningen trenger flere tall.';
    const fees = estimate.missingFees ? ' Anslag uten alle kampanjegebyrer.' : '';
    return label+'Anslått eierkostnad '+nok(estimate.monthly)+' per måned.'+fees+(quoteWarning ? ' '+quoteWarning : '');
  }).join(' ');
}

export function catalogStatus(source, check) {
  const provenance = {bundled:'Katalogen følger med appen.',cache:'Katalogen er hentet fra en lagret kopi.',
    online:'Katalogen er oppdatert fra nett.'};
  const result = {pending:'Ser etter en oppdatering …',current:'Katalogen er sjekket.',offline:'Siste sjekk mislyktes.'};
  return [provenance[source],result[check]].filter(Boolean).join(' ');
}

export const archiveLimit = 12;
export const firstFilters = {q:'',availability:'I salg',sort:'featured'};
export const searchPageSize = 18;
export function hasSearchConstraints(filters) {
  return Object.keys(filters).some(key=>!['q','availability','sort','show','highlight','estimate'].includes(key) && Boolean(filters[key])) ||
    (filters.availability!==undefined && filters.availability!==firstFilters.availability);
}

export function clearSearchConstraints(filters) {
  return {...firstFilters,q:filters.q ?? '',sort:filters.sort || firstFilters.sort,
    show:filters.show ?? '',highlight:filters.highlight ?? ''};
}

export function focusScrollDelta(target,top,bottom) {
  if (bottom<=top) return 0;
  if (target.top<top || target.bottom-target.top>=bottom-top) return target.top-top;
  return Math.max(0,target.bottom-bottom);
}

export function normalizeSearchProgress(value) {
  if (!value?.filters || typeof value.filters!=='object') return null;
  const strings = Object.fromEntries(Object.entries(value.filters).filter(([,field])=>typeof field==='string' ||
    Number.isSafeInteger(field)).map(([key,field])=>[key,String(field)]));
  const filters = {...firstFilters,...catalogFilters(strings)};
  delete filters.saved;
  if (!Object.hasOwn(catalogSorts,filters.sort)) filters.sort = firstFilters.sort;
  if (!['models','variants'].includes(filters.show)) delete filters.show;
  for (const key of ['china','offer','rate','verified','estimate']) if (filters[key]!=='1') delete filters[key];
  if (strings.availability==='') filters.availability='';
  else if (!['I salg','Oppført for salg','Lagerbil','Kommende','Avklar med forhandler'].includes(filters.availability)) {
    filters.availability = firstFilters.availability;
  }
  filters.q=filters.q.trim();
  if (!filters.price && !filters.priceMin) delete filters.estimate;
  const changed = Object.keys(filters).some(key=>filters[key]!==firstFilters[key]);
  if (!changed) return null;
  const count = Number.isInteger(value.count) ? Math.min(5000,Math.max(searchPageSize,value.count)) : searchPageSize;
  const scroll = Number.isFinite(value.scroll) ? Math.min(2_000_000,Math.max(0,Math.round(value.scroll))) : 0;
  return {filters,count,scroll};
}

export function normalizeJourney(raw, includeArchives = true) {
  const notes = Object.create(null);
  for (const [id, item] of Object.entries(raw?.notes ?? {})) {
    if (!savedId(id) || typeof item !== 'object' || item === null) continue;
    notes[id] = savedNote(item);
  }
  const costs = Object.create(null);
  for (const [id, item] of Object.entries(raw?.costs ?? {})) {
    if (!savedId(id) || !item || typeof item !== 'object') continue;
    costs[id] = {...costValues(item,[...carCostFields,...costSettingsFields]),
      ...(Number.isSafeInteger(item.price) && item.price > 25000000 && item.price <= 75000000 ? {price:item.price} : {}),
      offerId:savedId(item.offerId) ? item.offerId : '',quoteId:savedId(item.quoteId) ? item.quoteId : '',useQuote:item.useQuote === true,
      ...(item.loanInputs ? {loanInputs:normalizeLoanInputs(item.loanInputs)} : {})};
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
  const archives = new Map();
  if (includeArchives && Array.isArray(raw?.archives)) {
    for (const item of raw.archives) {
      if (!savedId(item?.id) || typeof item.name!=='string' || !item.name.trim() || !Number.isSafeInteger(item.at) ||
          item.at<=0 || item.at>8_640_000_000_000_000 || !item.state || archives.has(item.id)) continue;
      archives.set(item.id,{id:item.id,name:item.name.trim().slice(0,90),at:item.at,
        state:normalizeJourney({...item.state,reminders:{}},false),drafts:normalizeDrafts(item.drafts)});
      if (archives.size>=archiveLimit) break;
    }
  }
  return {favorites:savedIds(raw?.favorites),compare:savedIds(raw?.compare).slice(0,3),searches:base.searches,
    criteria:buyerCriteria(raw?.criteria ?? {}),notes,quotes,reminders,priceWatches:savedPriceWatches(raw?.priceWatches),
    recent:savedIds(raw?.recent).slice(0,3),searchProgress:normalizeSearchProgress(raw?.searchProgress),
    resumeMode:['compare','search','cost'].includes(raw?.resumeMode) ? raw.resumeMode : '',
    ...(includeArchives ? {archives:[...archives.values()]} : {}),
    costs,costSettings:costValues(raw?.costSettings,costSettingsFields),
    garage:costValues(raw?.garage,['length','width'])};
}

export function resumeOnHome(state, hasDraft, hasComparison) {
  const available = [hasDraft && 'cost',state.searchProgress && 'search',hasComparison && 'compare'].filter(Boolean);
  return available.includes(state.resumeMode) ? state.resumeMode : available[0] ?? null;
}

export function buyerRangeConflict({fuel,range,priority}) {
  return ['Bensin','Diesel','Hybrid'].includes(fuel) && Boolean(Number(range)>0 || priority==='range');
}

export function savedGarageFit(car, garage) {
  const clearance = garageClearance(car,garage);
  const checks = Object.entries(clearance).filter(([key])=>garage[key]>0);
  if (!checks.length) return null;
  const missing = checks.some(([,value])=>value==null);
  const insufficient = checks.some(([,value])=>value!=null && value<=0);
  return {checks,missing,insufficient};
}

export function modelVariants(catalog, car) {
  return catalog.cars.filter(candidate => candidate.brand === car.brand && candidate.model === car.model);
}

export function isSelectedSearchResult(car,selected,byModel) {
  return Boolean(selected && (car.id===selected.id ||
    byModel && car.brand===selected.brand && car.model===selected.model));
}

export function mobileResults(catalog, filters) {
  return listResults(catalog, filters);
}

export function comparisonSuggestions(catalog, selected, shortcuts, filters = {}, date = today()) {
  const anchor = selected.at(0);
  const seen = new Set([...selected,...shortcuts].map(carTitle));
  const options = {...filters,q:'',availability:filters.availability ?? 'I salg',show:'variants'};
  let candidates = listResults(catalog,options,[],date).cars.filter(car=>
    !seen.has(carTitle(car)) && (!anchor || car.fuel===anchor.fuel && car.body===anchor.body));
  if (anchor) {
    const knownPrice = car=>{
      const price = marketPrice(car,catalog.offers,date);
      return price.verified ? price.value : null;
    };
    const price = knownPrice(anchor);
    const distance = (a,b)=>Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a-b) : Infinity;
    const ranked = candidates.map(car=>({car,price:distance(price,knownPrice(car)),range:distance(anchor.range,car.range)}));
    ranked.sort((a,b)=>a.price-b.price || a.range-b.range);
    candidates = ranked.map(item=>item.car);
  }
  const models = [];
  for (const car of candidates) {
    const title = carTitle(car);
    if (seen.has(title)) continue;
    seen.add(title);
    models.push(car);
    if (models.length===3) break;
  }
  return models;
}

export const reminderKey = value => typeof value === 'string' &&
  /^(drive|quote)\.[a-z0-9-]{1,150}(\.[a-z0-9-]{1,150})?$/.test(value);

export function nearbyFilters(data, filters, date = today()) {
  const numeric = ['price','priceMin','range','winterRange','boot','tow','seats','serviceMonths','serviceKm'];
  const canIncludeEstimates = (filters.price || filters.priceMin) && !filters.estimate && !filters.verified;
  const keys = [...numeric,'brand','body','fuel','drive','availability','verified','offer','rate','china','servicePlan',
    ...(canIncludeEstimates ? ['estimate'] : [])];
  return keys.flatMap(key=>{
    const includeEstimate = key==='estimate';
    if (!filters[key] && !includeEstimate) return [];
    const next = {...filters,[key]:includeEstimate ? '1' : ''};
    let change = 1;
    if (numeric.includes(key)) {
      const all = listResults(data,{...next,show:'variants'},[],date).cars;
      const values = all.map(car=>{
        if (key==='winterRange') return Math.floor(measuredWinterRange(car.id) ?? 0);
        if (!['price','priceMin'].includes(key)) return car[key];
        const price = marketPrice(car,data.offers,date);
        return (price.verified || filters.estimate==='1') ? price.value : null;
      }).filter(value=>Number.isFinite(value) && value>0);
      if (!values.length) return [];
      const limit = key==='price' ? Math.min(...values) : Math.max(...values);
      next[key] = String(limit);
      change = Math.abs(limit-Number(filters[key]))/Number(filters[key]);
    }
    const {cars,byModel} = listResults(data,next,[],date);
    return cars.length ? [{key,value:next[key],count:cars.length,byModel,change}] : [];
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
