import { catalogFilters, comparisonLimit } from './core.js';

export const backupName = 'Bilkjopsguide-sikkerhetskopi.json';
export const backupLimit = 1_000_000;
export const savedId = value => typeof value === 'string' && /^[a-z0-9-]{1,150}$/.test(value) &&
  !['constructor','prototype'].includes(value);
export const savedIds = values => Array.isArray(values) ? [...new Set(values.filter(savedId))] : [];
export const savedDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value) ? value : '';

export const driveChecklist = [
  ['comfort','Still inn sete og ratt. Sjekk sikt og komfort.'],
  ['space','Prøv barneseter, bagasje eller utstyr du bruker.'],
  ['drive','Kjør på veier du vanligvis bruker.'],
  ['parking','Prøv parkering og manøvrering.'],
  ['controls','Prøv betjening og skjerm.'],
  ['offer','Be om skriftlig totalpris med levering og utstyr.']
];

export function savedNote(item) {
  const text = item?.text ?? item?.notes;
  const checks = savedIds(item?.checks).map(key => ({cargo:'space',road:'drive'})[key] ?? key);
  const price = Number.isSafeInteger(item?.price) && item.price > 0 && item.price <= 25000000 ? item.price : null;
  return {text:typeof text === 'string' ? text.slice(0,2000) : '',
    checks:driveChecklist.map(([key])=>key).filter(key=>checks.includes(key)),price,until:price ? savedDay(item.until) : ''};
}

export const quoteLimit = 12;
const money = value => Number.isSafeInteger(value) && value >= 0 && value <= 25000000 ? value : null;
export function savedQuote(item) {
  if (!savedId(item?.id) || !money(item.price)) return null;
  return {id:item.id, dealer:typeof item.dealer === 'string' ? item.dealer.trim().slice(0,100) : '',
    price:item.price, fees:money(item.fees), tires:['included','extra','unknown'].includes(item.tires) ? item.tires : 'unknown',
    tiresPrice:item.tires === 'extra' ? money(item.tiresPrice) : null,
    until:savedDay(item.until), delivery:savedDay(item.delivery)};
}

export function savedQuotes(values) {
  return Object.fromEntries(Object.entries(values ?? {}).flatMap(([id,items])=>{
    if (!savedId(id) || !Array.isArray(items)) return [];
    const entries = new Map();
    for (const value of items) {
      const item = savedQuote(value);
      if (item && !entries.has(item.id)) entries.set(item.id,item);
      if (entries.size === quoteLimit) break;
    }
    return [[id,[...entries.values()]]];
  }));
}

export function savedPriceWatches(values) {
  const observation = entry => {
    if (!money(entry?.value) || !savedDay(entry.checked) || typeof entry.source !== 'string') return null;
    try {
      const url = new URL(entry.source);
      if (url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 1500) {
        return {value:entry.value,checked:entry.checked,source:url.href};
      }
    } catch { /* Ignore invalid catalog evidence. */ }
    return null;
  };
  return Object.fromEntries(Object.entries(values ?? {}).flatMap(([id,item])=>{
    if (!savedId(id)) return [];
    const first = observation(item?.first);
    const latest = observation(item?.latest);
    return first && latest && first.checked <= latest.checked ? [[id,{first,latest}]] : [];
  }));
}

export function savedSearches(values) {
  const entries = new Map();
  for (const item of Array.isArray(values) ? values : []) {
    if (typeof item?.query !== 'string' || item.query.length > 1500 ||
      typeof item.label !== 'string' || !item.label.trim()) continue;
    const query = new URLSearchParams(catalogFilters(Object.fromEntries(new URLSearchParams(item.query))));
    query.delete('saved');
    query.sort();
    if ([...query].length && !entries.has(query.toString())) {
      entries.set(query.toString(),{query:query.toString(),label:item.label.trim().slice(0,200)});
    }
  }
  return [...entries.values()];
}

function notes(values) {
  const entries = values && typeof values === 'object' && !Array.isArray(values) ? Object.entries(values) : [];
  return Object.fromEntries(entries.filter(([id,item])=>savedId(id) && item && typeof item === 'object')
    .map(([id,item])=>[id,savedNote(item)]));
}

export function createBackup(state, includeNotes) {
  return {
    format:'bilkjopsguide-backup',version:1,favorites:savedIds(state.favorites),compare:savedIds(state.compare),
    searches:savedSearches(state.searches),
    ...(state.priceWatches ? {priceWatches:savedPriceWatches(state.priceWatches)} : {}),
    ...(includeNotes ? {notes:notes(state.notes),...(state.quotes ? {quotes:savedQuotes(state.quotes)} : {})} : {})
  };
}

export function parseBackup(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > backupLimit) throw new Error('Filen er større enn 1 MB.');
  const data = JSON.parse(text.replace(/^\uFEFF/,''));
  if (data?.format !== 'bilkjopsguide-backup' || data.version !== 1 ||
    !['favorites','compare','searches'].every(key=>Array.isArray(data[key]))) throw new Error('Filen er ikke en sikkerhetskopi fra Bilkjøpsguiden.');
  return createBackup(data,Object.hasOwn(data,'notes'));
}

export function mergeBackup(current, incoming) {
  const compare = savedIds([...current.compare,...incoming.compare]);
  const favorites = savedIds([...current.favorites,...incoming.favorites,...compare.slice(comparisonLimit)]);
  const mergedNotes = notes(current.notes);
  let conflicts = 0;
  for (const [id, item] of Object.entries(incoming.notes ?? {})) {
    if (!Object.hasOwn(mergedNotes,id)) { mergedNotes[id] = item; continue; }
    const kept = mergedNotes[id];
    if (kept.text && item.text && kept.text !== item.text || kept.price && item.price &&
      (kept.price !== item.price || kept.until !== item.until)) conflicts++;
    mergedNotes[id] = savedNote({
      text:kept.text || item.text,checks:[...kept.checks,...item.checks],
      price:kept.price ?? item.price,until:kept.price ? kept.until : item.until
    });
  }
  const quotes = savedQuotes(current.quotes);
  for (const [id,items] of Object.entries(incoming.quotes ?? {})) {
    const combined = new Map((quotes[id] ?? []).map(item=>[item.id,item]));
    for (const item of items) {
      if (!combined.has(item.id) && combined.size < quoteLimit) combined.set(item.id,item);
      else if (JSON.stringify(combined.get(item.id)) !== JSON.stringify(item)) conflicts++;
    }
    quotes[id] = [...combined.values()];
  }
  const priceWatches = savedPriceWatches(current.priceWatches);
  for (const [id,watch] of Object.entries(incoming.priceWatches ?? {})) {
    const local = priceWatches[id];
    priceWatches[id] = local ? {
      first:local.first.checked <= watch.first.checked ? local.first : watch.first,
      latest:local.latest.checked >= watch.latest.checked ? local.latest : watch.latest
    } : watch;
  }
  return {favorites,compare:compare.slice(0,comparisonLimit),notes:mergedNotes,
    quotes,priceWatches,
    searches:savedSearches([...(current.searches ?? []),...incoming.searches]),conflicts,overflow:compare.length > comparisonLimit};
}

export function downloadBackup(text) {
  const target = URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const link = document.createElement('a');
  link.href = target;
  link.download = backupName;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(target),10000);
}
