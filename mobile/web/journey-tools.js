import { carTitle, dateLabel, measure, nok, searchKey } from '../../public/core.js';
import { createBackup, mergeBackup, parseBackup, savedIds } from '../../public/journey-backup.js';
import { activeQuote, archiveLimit, httpsUrl, normalizeDrafts, normalizeJourney, quoteTotal } from './logic.js';

export function addRecent(ids, id) {
  return savedIds([id,...ids]).slice(0,3);
}

export function quoteQuestions(quote) {
  return [
    !quote && 'Hva er totalprisen levert for denne varianten?',
    quote?.fees == null && 'Er frakt, registrering og andre gebyrer med i prisen?',
    (!quote || quote.tires==='unknown') && 'Er vinterhjul inkludert, og hva koster de eventuelt?',
    quote?.tires==='extra' && quote.tiresPrice==null && 'Hva koster vinterhjulene ferdig montert?',
    !quote?.delivery && 'Når kan bilen leveres?',
    !quote?.until && 'Hvor lenge gjelder tilbudet?'
  ].filter(Boolean);
}

export function unknownQuoteCosts(quote) {
  return [
    quote.fees==null && 'gebyrer',
    (quote.tires==='unknown' || quote.tires==='extra' && quote.tiresPrice==null) && 'vinterhjul'
  ].filter(Boolean);
}

export function fastestOffer(offers) {
  const active = offers.filter(quote=>activeQuote(quote));
  const dated = active.filter(quote=>quote.delivery).sort((a,b)=>a.delivery.localeCompare(b.delivery));
  return dated.length>1 && dated[0].delivery!==dated.at(-1).delivery ? dated[0].delivery : '';
}

export function summaryParts({price,offer,estimate,note}, includeNotes) {
  const missing = offer ? unknownQuoteCosts(offer) : [];
  const offerLine = offer ? [
    'Tilbud: '+nok(quoteTotal(offer))+(offer.dealer ? ' hos '+offer.dealer : ''),
    offer.delivery && 'Levering '+dateLabel(offer.delivery),
    offer.until && (activeQuote(offer) ? 'Gyldig til ' : 'Utløpt ')+dateLabel(offer.until),
    missing.length && 'Avklar '+missing.join(' og ')
  ].filter(Boolean).join(' · ') : 'Kontantpris: '+price;
  const excerpt = includeNotes && note?.trim().replace(/\s+/g,' ');
  return [offerLine,estimate && nok(estimate.monthly)+' per måned · eierkostnad over '+estimate.years+' år'+
    (estimate.annualKm!=null ? ' · '+measure(estimate.annualKm,'km per år') : ''),
    excerpt && 'Notat: '+excerpt.slice(0,220)+(excerpt.length>220 ? ' …' : '')]
    .filter(Boolean);
}

export function summaryText(entries, includeNotes) {
  const heading = 'Mitt kjøpsgrunnlag · Bilkjøpsguiden';
  const sections = entries.slice(0,3).map(entry=>[entry.title,...summaryParts(entry,includeNotes)].join('\n'));
  return [heading,...sections].join('\n\n');
}

export function incomingDealerCars(catalog, text) {
  if (typeof text!=='string' || text.length>4096) return [];
  const url = httpsUrl(text.match(/https:\/\/[^\s<>"]+/i)?.[0]?.replace(/[),.;]+$/,''));
  if (!url) return [];
  const incoming = new URL(url);
  const host = value=>value.hostname.replace(/^www\./,'');
  const modelKey = car=>searchKey(car.brand)+'/'+searchKey(car.model);
  const exact = [];
  const models = new Map();
  const words = searchKey(decodePath(incoming.pathname+incoming.search));
  const trimUrl = value=>{
    const query = [...value.searchParams].filter(([key])=>!/^utm_|^(gclid|fbclid)$/i.test(key));
    return value.pathname.replace(/\/+$/,'')+'?'+new URLSearchParams(query.sort()).toString();
  };
  for (const car of catalog.cars) {
    const links = [car.maker,car.source,car.specSource].map(httpsUrl).filter(Boolean).map(value=>new URL(value));
    const onHost = links.filter(value=>host(value)===host(incoming));
    if (onHost.some(value=>incoming.pathname!=='/' && trimUrl(value)===trimUrl(incoming))) exact.push(car);
    const name = searchKey(car.model);
    const full = searchKey(carTitle(car));
    if ((name.length>=3 && onHost.length && words.includes(name) || full.length>=6 && words.includes(full)) &&
        !models.has(modelKey(car))) models.set(modelKey(car),car);
  }
  const exactModels = new Set(exact.map(modelKey));
  if (exact.length===1) return [{car:exact[0],exact:true}];
  const candidates = exactModels.size===1 ? new Map(exact.map(car=>[modelKey(car),car])) : models;
  return [...candidates.values()].slice(0,5).map(car=>({car,exact:false,label:carTitle(car)}));
}

function decodePath(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

export function hasHuntData(state,drafts) {
  return Boolean(state.favorites.length || state.compare.length || state.searches.length || state.recent.length || state.searchProgress ||
    Object.keys(state.notes).length || Object.values(state.quotes).some(list=>list.length) ||
    Object.keys(state.costs).length || Object.keys(state.costSettings).length || Object.keys(state.garage).length ||
    Object.keys(state.reminders).length || drafts.length ||
    Object.entries(state.criteria).some(([key,value])=>key==='priority' ? value!=='price' : Boolean(value)));
}

export function changeHunt(current,drafts,{id,name,at,reopen}) {
  const item = current.archives.find(entry=>entry.id===reopen);
  if (reopen && !item) return null;
  const archives = current.archives.filter(entry=>entry.id!==reopen);
  if (hasHuntData(current,drafts)) {
    if (archives.length>=archiveLimit || !name?.trim()) return null;
    archives.unshift({id,name,at,state:normalizeJourney({...current,reminders:{}},false),drafts:normalizeDrafts(drafts)});
  }
  return {state:normalizeJourney({...item?.state,archives}),drafts:item?.drafts ?? []};
}

export function mobileBackup(state, includeNotes) {
  const copy = createBackup(state,includeNotes);
  if (includeNotes && Object.keys(state.costs).length) {
    copy.costs = Object.fromEntries(Object.entries(state.costs).map(([id,car])=>[id,{...state.costSettings,...car}]));
  }
  if (includeNotes && state.archives.length) copy.archives = state.archives;
  return copy;
}

export function mergeMobileBackup(state,text) {
  const incoming = parseBackup(text);
  const privateData = Object.hasOwn(incoming,'notes');
  const privateFields = privateData ? JSON.parse(text.replace(/^\uFEFF/,'')) : {};
  const imported = normalizeJourney({archives:privateFields.archives,costs:privateFields.costs});
  const known = new Set(state.archives.map(item=>item.id));
  const newArchives = imported.archives.filter(item=>!known.has(item.id));
  const merged = mergeBackup(state,incoming);
  const costs = {...state.costs};
  for (const [id,input] of Object.entries(imported.costs)) {
    if (!Object.hasOwn(costs,id)) costs[id] = input;
    else if (JSON.stringify(costs[id])!==JSON.stringify(input)) merged.conflicts++;
  }
  const archives = [...state.archives,...newArchives];
  return {...merged,archiveOverflow:archives.length>archiveLimit,
    state:normalizeJourney({...state,...merged,costs,archives:archives.slice(0,archiveLimit)})};
}
