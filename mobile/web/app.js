import { carTitle, carHref, carOffers, catalogFilters, catalogHighlights, catalogSorts, comparisonFacts, comparisonPriceNote, dateLabel, decimal, garageClearance, hasServiceFilters, invalidPriceRange, marketPrice, measure, nok, pct, priceEvidence, priceProvenance, priceStatus, resultHighlight, serviceFilterKeys, serviceFilterLabel, unique } from '../../public/core.js';
import { buyerAdjustments, buyerCriteria, buyerMatches, defaultCostSettings, matchingBuyerVariants, ownershipAmountLabels, ownershipCost, ownershipDeposit, ownershipLoanOptions } from '../../public/purchase.js';
import { differentWinterConditions, winterResult, winterTestFor } from '../../public/winter.js';
import { catalogHighlightFor, serviceComparisonLabel, serviceFilterCount, serviceFilterFields, servicePanel, syncServiceFilters, toggleServicePreset } from '../../public/specs.js';
import { activeQuote, archiveLimit, buyerRangeConflict, catalogStatus, checklist, clearSearchConstraints, comparisonSuggestions, costAnnouncement, costSettingsFields, firstFilters, focusScrollDelta, hasSearchConstraints,
  httpsUrl, isSelectedSearchResult, keepUnavailableDraftFields, mobileResults, modelSuggestions, modelVariants, nearbyFilters, normalizeDrafts, normalizeJourney, normalizeLoanInputs, normalizeSearchProgress, priceWatch, quoteTotal,
  remainingCostDraft, resumableCostDrafts, resumeOnHome, savedGarageFit, searchPageSize as pageSize, sharedRoute, validCatalog } from './logic.js';
import { newerCatalog } from '../../public/catalog-version.js';
import { backupLimit, createBackup, downloadBackup, quoteLimit, savedNote, savedQuote } from '../../public/journey-backup.js';
import { campaignOffers, ownershipInputs, ownershipPriceInfo, ownershipScenarios } from './ownership.js';
import { addRecent, changeHunt, fastestOffer, hasHuntData, incomingDealerCars, mergeMobileBackup, mobileBackup,
  quoteQuestions, summaryParts, summaryText, unknownQuoteCosts } from './journey-tools.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[character]);
const icons = {
  home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
  search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  compare:'<rect x="3" y="6" width="7" height="14" rx="2"/><rect x="14" y="3" width="7" height="17" rx="2"/>',
  heart:'<path d="M20.8 8.8c0 4.2-8.8 9.7-8.8 9.7S3.2 13 3.2 8.8a4.5 4.5 0 0 1 8.8-1.4 4.5 4.5 0 0 1 8.8 1.4Z"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H5m6 6-6-6 6-6"/>',
  settings:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  car:'<path d="m4 12 2-6h12l2 6m-16 0h16l1 2v4H3v-4zm2 6v2m12-2v2M6 15h2m8 0h2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3"/>',
  share:'<path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8"/>',
  sort:'<path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/>',
  grid:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  box:'<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3M4 12h16"/>',
  road:'<path d="m7 3-4 18m14-18 4 18M12 4v3m0 4v3m0 4v2"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',
  tow:'<path d="M3 7h11l4 7h3M3 7v7h4m5 0h5"/><circle cx="9.5" cy="15.5" r="2.5"/>',
  filter:'<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="var(--paper)"/><circle cx="16" cy="17" r="2" fill="var(--paper)"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  plus:'<path d="M5 12h14m-7-7v14"/>',
  flag:'<path d="M5 21V4c4-3 8 3 14 0v10c-6 3-10-3-14 0"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9m-10 4h6"/>',
  shield:'<path d="m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8.5 12 2.4 2.4 4.6-5"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2c-1.4 1-2 1.5-2 3M12 17h.01"/>',
  wallet:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-6v4h6M7 9h3"/>'
};
const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>';
const labelButton = (label, action, style = '', extra = '', symbol = '') =>
  '<button class="' + style + '" type="button" data-do="' + action + '" ' + extra + '>' + (symbol ? icon(symbol) : '') + esc(label) + '</button>';
const glyphButton = (label, action, symbol, extra = '') =>
  '<button type="button" class="glyph" data-do="' + action + '" aria-label="' + esc(label) + '" ' + extra + '>' + icon(symbol) + '</button>';
const link = (label, value, style = 'source') => {
  const url = httpsUrl(value);
  return url ? '<a class="' + style + '" href="' + esc(url) + '">' + esc(label) + icon('chevron') + '</a>' : '';
};
const select = (name, label, options, selected) => '<label>' + label + '<select name="' + name + '">' + options.map(([value, title]) =>
  '<option value="' + esc(value) + '"' + (String(selected ?? '') === String(value) ? ' selected' : '') + '>' + esc(title) + '</option>').join('') + '</select></label>';
const numberField = (name, label, value, options = '') => '<label>' + label + '<input name="' + name + '" type="number" inputmode="decimal" value="' + esc(value) + '" ' + options + '></label>';
const imagePaths = new Set(build.photos);
const tabs = [['home','Oversikt','home'], ['search','Finn bil','search'], ['compare','Sammenlign','compare'], ['saved','Lagret','heart']];
const preferenceKey = 'bilkjopsguide.journey.v1';
const catalogKey = 'bilkjopsguide.catalog.v1';
const draftStorageKey = 'bilkjopsguide.cost-drafts.v1';
const tabStacks = new Map(tabs.map(([id])=>[id,[{type:id}]]));
const costDrafts = new Map();
const splitSearchWidth = 56;
let searchLayoutScale = 100;
let wideSearch = matchMedia(`(min-width: ${splitSearchWidth}rem)`);
let searchListScroll = 0;
let searchLayout = '';
let activeTab = 'home';
let journey = normalizeJourney(null);
let catalog = bundledCatalog;
let byId = new Map(catalog.cars.map(car=>[car.id,car]));
let publishedIds = new Set();
let stack = tabStacks.get(activeTab);
let filters = {...firstFilters};
let count = pageSize;
let matchingSuggestions = null;
let suggesting = false;
let toastTimer;
let undoAction;
let noteTimer;
let refreshRunning = false;
let checkedAt = 0;
let catalogSource = 'bundled';
let catalogCheck;
let queuedRoute;
let initialized = false;
let searchFrame;
let searchProgressTimer;
let trackingSearch = false;
let resumeSearchOnOpen = true;
let filterDraft;
let costFrame;
let costStatusTimer;
let sheetReturn;

function installCatalog(data, source) {
  catalog = data;
  catalogSource = source;
  byId = new Map(data.cars.map(car=>[car.id,car]));
  matchingSuggestions = null;
}

function getStorage(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function setStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}
function native(type, value) {
  const packet = { type, value };
  if (globalThis.webkit?.messageHandlers?.bilGuide) {
    globalThis.webkit.messageHandlers.bilGuide.postMessage(packet);
    return true;
  }
  if (globalThis.BilGuideNative) {
    globalThis.BilGuideNative.send(JSON.stringify(packet));
    return true;
  }
  return false;
}
function save(value = journey) {
  const serialized = JSON.stringify(value);
  if (new TextEncoder().encode(serialized).length <= 2_000_000 &&
    (native('save',serialized) || setStorage(preferenceKey,value))) return true;
  toast('Enheten kunne ikke lagre endringen.');
  return false;
}
function toast(message, undo) {
  const status = $('sheet').open && $('sheet-status');
  if (status && !undo) {
    status.textContent = message;
    return;
  }
  clearTimeout(toastTimer);
  undoAction = undo;
  $('toast-message').textContent = message;
  $('toast-undo').hidden = !undo;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(clearToast,undo ? 8500 : 3300);
}
function clearToast() {
  clearTimeout(toastTimer);
  if (undoAction && document.activeElement===$('toast-undo')) {
    toastTimer = setTimeout(clearToast,1200);
    return;
  }
  undoAction = null;
  $('toast').classList.remove('visible');
  $('toast-message').textContent = '';
  $('toast-undo').hidden = true;
}
function current() { return stack.at(-1); }
function carsFor(ids) { return ids.map(id => byId.get(id)).filter(Boolean); }
function photo(car, alt = '') {
  return imagePaths.has(car.image)
    ? '<img src=".' + esc(car.image) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async">'
    : '<div class="placeholder">' + icon('car') + '</div>';
}
const modelImageLabel = car => car.image?.startsWith('/media/modell-') ? 'KI-illustrasjon' : 'Modellbilde';

function galleryPhotos(car) {
  return Array.isArray(car?.gallery?.photos) ? car.gallery.photos.filter(item=>
    imagePaths.has(item?.image) && item.subject && item.credit && item.license && httpsUrl(item.source) && httpsUrl(item.licenseUrl)) : [];
}

function photoCredit(item) {
  return '<span class="photo-credit"><a href="' + esc(httpsUrl(item.source)) + '">' + esc(item.credit) +
    '</a> · <a href="' + esc(httpsUrl(item.licenseUrl)) + '">' + esc(item.license) + '</a>' +
    (item.changes ? ' · ' + esc(item.changes) : '') + '</span>';
}

function galleryFrame(car,item,index,total) {
  return '<figure class="gallery-frame">' + photo(item,item.subject + ' · ' + car.gallery.pictured) +
    '<figcaption><strong>' + esc(item.subject) + '</strong> <span class="muted">· ' + (index+1) + ' av ' + total +
    '</span>' + photoCredit(item) + '</figcaption></figure>';
}

function openCarPhotos(car) {
  const photos = galleryPhotos(car);
  if (!photos.length) {
    if (imagePaths.has(car.image)) openSheet(carTitle(car),'<div class="photo-view">' +
      photo(car,modelImageLabel(car) + ' av ' + carTitle(car)) +
      '<p class="muted small">' + modelImageLabel(car) + ' av modellen. Utstyr og utseende kan avvike.</p>' +
      link('Bildekilde',car.imageSource) + '</div>','photo-sheet');
    return;
  }
  openSheet('Bilder av ' + carTitle(car),'<p class="muted small"><strong>' + esc(car.gallery.pictured) + '</strong>' +
    (car.gallery.note ? ' · ' + esc(car.gallery.note) : '') + '</p>' +
    '<div id="gallery-frame" class="photo-view" aria-live="polite">' + galleryFrame(car,photos[0],0,photos.length) + '</div>' +
    (photos.length>1 ? '<div class="gallery-thumbs" role="group" aria-label="Velg motiv">' + photos.map((item,index)=>
      '<button class="gallery-thumb" type="button" data-do="gallery-photo" data-id="' + esc(car.id) +
      '" data-index="' + index + '" aria-pressed="' + (index===0) + '">' + photo(item) +
      '<span>' + esc(item.subject) + '</span></button>').join('') + '</div>' : ''),'photo-sheet');
}
function priceFor(car) { return marketPrice(car, catalog.offers); }
function priceText(car) { const {value} = priceFor(car); return value == null ? 'Pris avventes' : nok(value); }
function priceNote(price, text = priceStatus(price)) {
  return '<span class="price-note' + (price.verified ? ' verified' : '') + '">' +
    (price.verified ? icon('check') : '') + esc(text) + '</span>';
}
function recordPrices() {
  let changed = false;
  for (const car of carsFor(journey.favorites)) {
    const old = journey.priceWatches[car.id];
    const next = priceWatch(old,priceFor(car));
    if (next && JSON.stringify(old)!==JSON.stringify(next)) {
      journey.priceWatches[car.id] = next;
      changed = true;
    }
  }
  return changed;
}
const compareIds = () => tabStacks.get('compare')[0].sharedIds ?? journey.compare;
const newId = prefix=>prefix+'-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),value=>value.toString(36)).join('-');
const fieldSpecs = [
  ['WLTP-rekkevidde', 'range', 'km'], ['Lading 10–80 %', 'chargeMinutes', 'min'],
  ['Bagasjerom', 'boot', 'l'], ['Tilhengervekt med brems', 'tow', 'kg'], ['Seter', 'seats', ''],
  ['Drivhjul', 'drive', null], ['Lengde', 'lengthMm', 'mm'], ['Karosseribredde', 'widthMm', 'mm'], ['Bredde med speil', 'mirrorWidthMm', 'mm']
];
const displaySpec = (car, field, unit) => car[field] == null ? '–' :
  field === 'drive' ? car.drive : unit ? measure(car[field], unit) : decimal(car[field]);

const cardCompareContent = picked => icon(picked ? 'check' : 'compare')+
  '<span class="card-compare-label">'+(picked ? 'Valgt' : 'Sammenlign')+'</span>';

function compactCar(car, extra = '', highlightKey = '', currentResult = false, showWinter = false) {
  const id = 'data-id="' + esc(car.id) + '"';
  const title = carTitle(car);
  const name = title + ' · ' + car.trim;
  const price = priceFor(car);
  const priceLabel = price.value == null ? 'Pris avventes' : priceText(car) + ' · ' + priceStatus(price);
  const saved = journey.favorites.includes(car.id);
  const picked = journey.compare.includes(car.id);
  const facts = [['WLTP-rekkevidde',car.range,'km'],['Bagasje',car.boot,'l'],['Hengervekt',car.tow,'kg']]
    .filter(([,value])=>value!=null);
  const metrics = facts.map(([label,value,unit])=>'<span><small>'+label+'</small><strong>'+esc(measure(value,unit))+'</strong></span>').join('');
  const highlights = [...new Set(showWinter ? ['winter',highlightKey] : [highlightKey])]
    .map(key=>catalogHighlightFor(car,key,price)).filter(Boolean);
  const spokenFacts = highlights.length ? highlights.map(item=>item.label+' '+item.value) : facts.map(([label,value,unit])=>label+' '+measure(value,unit));
  return '<article class="compact-car"><button type="button" class="compact-main" data-do="detail" ' + id +
    (currentResult ? ' aria-current="true"' : '') +
    ' aria-label="' + esc([name,priceLabel,...spokenFacts].join(' · ')) + '"><span class="compact-photo">' + photo(car) +
    (imagePaths.has(car.image) ? '<span class="model-image-tag">' + modelImageLabel(car) + '</span>' : '') +
    '</span><span class="compact-copy"><strong>' + esc(title) + '</strong><small>' + esc(car.trim) +
    '</small><small class="compact-category">' + esc(car.fuel + ' · ' + car.body) + '</small><b>' + esc(priceText(car)) + '</b>' +
    (price.value==null ? '' : priceNote(price)) +
    '</span>'+(highlights.length ? '<span class="card-highlights">'+highlights.map(highlight=>'<span class="compact-highlight"><small>' + esc(highlight.label) + '</small><strong>' + esc(highlight.value) +
      '</strong>' + (highlight.note ? '<small>' + esc(highlight.note) + '</small>' : '') + '</span>').join('')+'</span>' :
      metrics ? '<span class="card-metrics">'+metrics+'</span>' : '') +
    '</button><div class="compact-actions">' +
    glyphButton((saved ? 'Fjern fra lagrede biler: ' : 'Lagre ') + title + ' · ' + car.trim,'favorite','heart',id + ' aria-pressed="' + saved + '"') +
    '<button type="button" class="glyph card-compare" data-do="compare-toggle" '+id+' aria-pressed="'+picked+
    '" aria-label="'+esc((picked ? 'Fjern fra sammenligning: ' : 'Sammenlign ')+name)+'">'+cardCompareContent(picked)+'</button></div>' +
    (extra ? '<div class="compact-extra">' + extra + '</div>' : '') + '</article>';
}

function home() {
  const picks = mobileResults(catalog, {verified:'1', availability:'I salg'}).cars.slice(0, 3);
  const savedCars = carsFor(journey.favorites);
  const comparisonCars = carsFor(journey.compare);
  const draft = latestDraft();
  const lastCost = carsFor(Object.keys(journey.costs)).at(-1);
  const activity = resumeOnHome(journey,Boolean(draft || lastCost),Boolean(comparisonCars.length));
  const choices = {
    cost:draft ? {action:'resume-draft',label:'Fortsett beregningen',text:draft.title,symbol:'wallet'} :
      lastCost && {action:'saved-costs',label:'Se lagret beregning',id:lastCost.id,text:carTitle(lastCost)+' · '+lastCost.trim,symbol:'wallet'},
    search:journey.searchProgress && {action:'resume-search',label:'Fortsett søket',
      text:searchDescription(journey.searchProgress.filters,2) || 'Med dine filtre',symbol:'search'},
    compare:comparisonCars.length && {action:'open-tab-root',id:'compare',label:'Fortsett sammenligningen',
      text:comparisonCars.map(carTitle).join(' · '),symbol:'compare'}
  };
  const continuation = choices[activity] || (journey.searches.length ?
    {action:'open-search',id:'0',label:'Fortsett et lagret søk',text:journey.searches[0].label,symbol:'search'} : savedCars.length ?
    {action:'open-tab-root',id:'saved',label:'Fortsett biljakten',text:carTitle(savedCars.at(-1)),symbol:'heart'} : null);
  const otherActivities = Object.values(choices).filter(choice=>choice && choice!==continuation);
  const continued = continuation ? '<section class="section home-continuation" aria-label="Fortsett biljakten">' +
    '<button type="button" class="chooser resume-choice" data-do="'+continuation.action+'"'+
    (continuation.id ? ' data-id="'+continuation.id+'"' : '')+'><span class="chooser-icon">'+icon(continuation.symbol)+
    '</span><span><strong>'+continuation.label+'</strong><small>'+esc(continuation.text)+'</small></span>'+
    icon('chevron')+'</button>' + (otherActivities.length ? '<details class="more-activity" id="more-activity"' +
      (current().moreActivityOpen ? ' open' : '') + '><summary>Annen aktivitet</summary>' +
      otherActivities.map(choice=>labelButton(choice.label,choice.action,'quiet',choice.id ? 'data-id="'+esc(choice.id)+'"' : '',choice.symbol)).join('') +
      '</details>' : '') + '</section>' : '';
  return '<div class="home-lead"><section class="home-start" aria-label="Start biljakten"><div class="home-intro"><h1>Finn din <span>neste bil</span></h1>' +
    '<form class="hero-search" id="home-search" role="search"><label>' + icon('search') +
    '<input id="home-query" type="search" name="q" maxlength="160" value="' + esc(current().query) +
    '" placeholder="Merke eller modell" aria-label="Søk etter merke eller modell" aria-controls="home-suggestions" autocomplete="off" enterkeyhint="search"></label>' +
    '<button type="submit" class="hero-submit">Søk</button></form><div id="home-suggestions" class="search-suggestions" hidden></div></div>' +
    '<button type="button" class="buyer-shortcut" data-do="buyer"><span class="chooser-icon">' + icon('filter') +
    '</span><span><strong>Bilvelger</strong><small>Få bilforslag ut fra budsjett og behov</small></span>' + icon('chevron') + '</button></section>' + continued + '</div>' +
    '<section class="section home-explore" id="home-explore" aria-labelledby="explore-title"><div class="section-head"><h2 id="explore-title">Utforsk biler</h2>' +
    labelButton('Se alle biler','search-start','quiet','','arrow') + '</div>' +
    '<div class="explore-grid">' + exploreTopics.map(([key,label,caption,brand,model,symbol]) => {
      const car = catalog.cars.find(car=>car.brand===brand && car.model===model && imagePaths.has(car.image));
      return '<button class="explore-card" type="button" data-do="preset" data-id="' + key + '">' +
        '<span class="explore-image">' + (car ? photo(car) : icon(symbol)) + '</span>' +
        '<span class="explore-copy"><strong>' + label + '</strong><small>' + caption + '</small></span>' +
        icon('chevron') + '</button>';
    }).join('') + '</div></section>' +
    (picks.length ? '<section class="section home-picks"><div class="section-head"><h2>Biler med sjekket pris</h2>' +
      labelButton('Se alle','preset','quiet','data-id="verified"','arrow') +
      '</div><div class="compact-list">' + picks.map(car => compactCar(car)).join('') + '</div></section>' : '');
}

function searchPage() {
  return '<section class="section page-head search-head"><div class="search-title"><h1>Finn bil</h1><div id="save-search-action"></div></div><form id="search-form" class="search-form" role="search">' +
    '<label class="search-input">' + icon('search') + '<input id="query" type="search" name="q" maxlength="160" value="' + esc(filters.q) +
    '" placeholder="Merke eller modell" aria-label="Søk etter merke eller modell" aria-controls="search-suggestions" autocomplete="off" enterkeyhint="search"></label>' +
    glyphButton('Tøm søketeksten','clear-query','close','id="query-clear"'+(filters.q ? '' : ' hidden')) +
    '</form><div id="search-suggestions" class="search-suggestions" hidden></div></section>' +
    '<div class="section search-tools" role="group" aria-label="Avgrens søket">' +
    '<select id="quick-price" name="price" aria-label="Makspris"></select><select id="quick-range" name="range" aria-label="Minste WLTP-rekkevidde"></select>' +
    labelButton('Filtre','filters','filter-button','id="filter-toggle" aria-haspopup="dialog"','filter') +
    '<div id="search-selection" hidden></div></div>' +
    '<div class="section pills" id="filter-pills"></div>' +
    '<section class="section results" id="results" aria-label="Søkeresultater">' +
    '<div class="result-bar"><p class="result-count" id="result-count" tabindex="-1" role="status"></p>' +
    labelButton('Sorter','sort','result-sort','id="sort-toggle" aria-haspopup="dialog"','sort') +
    '<details class="search-display"><summary>Visningsvalg</summary><div class="display-options">' +
    '<div class="result-layout" role="group" aria-label="Treffvisning">' + ['grid','list'].map(layout=>
      glyphButton(layout==='grid' ? 'Bildevisning' : 'Listevisning','result-layout',layout,
        'data-id="' + layout + '" aria-pressed="' + (resultLayout()===layout) + '"')).join('') +
    '</div><div class="form-grid">' +
    select('show','Vis',[['','Automatisk'],...Object.entries(showLabels)],filters.show) + '<div class="search-highlight">' +
    select('highlight','Fremhev på bilkort',[['','Standard'],...Object.entries(catalogHighlights)],filters.highlight || '') +
    '</div></div></div></details></div><div id="result-cards"></div></section>';
}

const showLabels = {models:'Én per modell',variants:'Alle varianter'};
const resultLayout = () => searchLayout || 'list';
const resultLabel = (count, byModel) => count + ' ' + (byModel
  ? count===1 ? 'modell' : 'modeller' : count===1 ? 'variant' : 'varianter');

function searchSuggestions(output) {
  const container = $('search-suggestions');
  const show = filters.q.trim().length >= 2 && (suggesting || !output.cars.length);
  const models = show ? modelSuggestions(suggestionCars(filters),filters.q,!output.cars.length) : [];
  paintSuggestions(container,models,output.cars.length ? 'Forslag' : 'Mente du?','suggestion');
}

function suggestionCars({q,...options}) {
  const key = JSON.stringify(options);
  if (matchingSuggestions?.key !== key) {
    matchingSuggestions = {key,cars:mobileResults(catalog,{...options,show:'models'}).cars};
  }
  return matchingSuggestions.cars;
}

function paintSuggestions(container,models,heading,action) {
  container.hidden = models.length === 0;
  container.innerHTML = models.length ? '<p class="muted small">' + heading + '</p><ul>' +
    models.map(name=>'<li>' + labelButton(name,action,'suggestion','data-id="' + esc(name) + '"','search') + '</li>').join('') +
    '</ul>' : '';
}

function homeSuggestions(input) {
  const models = input.value.trim().length < 2 ? [] :
    modelSuggestions(suggestionCars(firstFilters),input.value);
  paintSuggestions($('home-suggestions'),models,'Modellforslag','home-suggestion');
}

function searchQuery(values = filters) {
  const query = new URLSearchParams(catalogFilters(values));
  query.sort();
  return query.toString();
}

function activeFilterChips(filters) {
  return [
    ['winterRange', filters.winterRange && 'Min. ' + measure(Number(filters.winterRange), 'km målt vinterrekkevidde')],
    ['price', filters.price && 'Inntil ' + nok(Number(filters.price))],
    ['priceMin', filters.priceMin && 'Fra ' + nok(Number(filters.priceMin))], ['fuel', filters.fuel],
    ['range', filters.range && measure(Number(filters.range), 'km WLTP') + ' eller mer'],
    ['boot', filters.boot && measure(Number(filters.boot), 'l bagasje') + ' eller mer'],
    ['tow', filters.tow && measure(Number(filters.tow), 'kg henger') + ' eller mer'],
    ...serviceFilterKeys.map(key=>[key,serviceFilterLabel(key,filters[key])]),
    ['brand',filters.brand],['body',filters.body],['seats',filters.seats && filters.seats + ' seter eller mer'],
    ['offer',filters.offer && 'Kampanje'],['rate',filters.rate && 'Kampanjerente'],['china',filters.china && 'Kinesiske elbilmerker'],
    ['show',showLabels[filters.show]],['drive',filters.drive],['verified',filters.verified && 'Sjekket pris'],
    ['estimate',(filters.price || filters.priceMin) && filters.estimate && 'Med prisanslag'],
    ['availability', filters.availability !== firstFilters.availability && (filters.availability || 'Alle salgsstatuser')]
  ].filter(([, value]) => value);
}
const filterChip = ([key,value], action) =>
  labelButton(value+' ×',action,'pill active','data-id="'+key+'" aria-label="Fjern filter '+esc(value)+'"');

function updateQuickFilter(key, choices, all, format) {
  const field = $('quick-'+key);
  const value = Number(filters[key]);
  const options = [...new Set([...choices,...(value ? [value] : [])])].sort((a,b)=>a-b);
  const markup = '<option value="">'+all+'</option>'+options.map(amount=>
    '<option value="'+amount+'">'+esc(format(amount))+'</option>').join('');
  if (field.innerHTML!==markup) field.innerHTML = markup;
  field.value = filters[key] || '';
}

function updateSearchSelection() {
  const container = $('search-selection');
  const count = journey.compare.length;
  container.hidden = !count;
  if (!count) { container.innerHTML = ''; return; }
  const choose = count===1;
  container.innerHTML = '<button type="button" class="selection-next" data-do="'+(choose ? 'compare-picker' : 'my-comparison')+'"'+
    (choose ? ' aria-haspopup="dialog"' : '')+'><span>'+count+(choose ? ' bil' : ' biler')+' valgt</span><strong>'+
    (choose ? 'Velg bil nummer to' : 'Se sammenligning')+'</strong>'+icon('arrow')+'</button>';
}

function showResults() {
  cancelAnimationFrame(searchFrame);
  if (!$('results')) return;
  const output = mobileResults(catalog, filters);
  $('query-clear').hidden = !filters.q;
  const applied = activeFilterChips(filters);
  updateQuickFilter('price',[...budgetPresets,800000,1000000].filter(value=>value>=Number(filters.priceMin || 0)),
    filters.price ? 'Ingen makspris' : 'Makspris',nok);
  updateQuickFilter('range',[300,450,500,600],filters.range ? 'Alle rekkevidder' : 'Rekkevidde',value=>decimal(value)+'+ km');
  updateSearchSelection();
  $('filter-toggle').innerHTML = icon('filter') + 'Filtre' + (applied.length ? '<b>' + applied.length + '</b>' : '');
  const sortToggle = $('sort-toggle');
  const order = catalogSorts[filters.sort] || catalogSorts.featured;
  sortToggle.innerHTML = icon('sort') + '<span>' + esc(filters.sort===firstFilters.sort ? 'Sorter' : order) + '</span>';
  sortToggle.setAttribute('aria-label','Sorter, ' + order);
  const alreadySaved = journey.searches.some(item=>item.query===searchQuery());
  const otherFilters = applied.filter(([key])=>key!=='price' && key!=='range');
  const hiddenCount = otherFilters.length-2;
  $('filter-pills').innerHTML = otherFilters.slice(0,2).map(chip=>filterChip(chip,'remove-filter')).join('') +
    (hiddenCount>0 ? labelButton('+'+hiddenCount+(hiddenCount===1 ? ' filter' : ' filtre'),'filters-more','pill','aria-haspopup="dialog"') : '');
  $('save-search-action').innerHTML = filters.q.trim() || applied.length || filters.highlight ?
    labelButton(alreadySaved ? 'Søk lagret' : 'Lagre søk','save-search','save-search-button','aria-pressed="' + alreadySaved + '"',alreadySaved ? 'check' : 'heart') : '';
  searchSuggestions(output);
  $('result-count').textContent = resultLabel(output.cars.length,output.byModel) +
    (filters.availability === firstFilters.availability ? ' i salg' : '');
  document.querySelector('.search-highlight select').value=filters.highlight || '';
  const display = document.querySelector('.search-display select[name="show"]');
  if (display) display.value = filters.show || '';
  const recent = !filters.q.trim() && !applied.length && filters.sort===firstFilters.sort ? carsFor(journey.recent) : [];
  const selected = $('detail-pane') && current().type==='detail' ? byId.get(current().id) : null;
  const highlight = resultHighlight(filters);
  $('result-cards').innerHTML = (recent.length ? '<details class="recent-cars" id="recent-cars"' + (tabStacks.get('search')[0].recentOpen ? ' open' : '') + '><summary>Nylig sett (' + recent.length + ')</summary><div>' +
    recent.map(car=>labelButton(carTitle(car)+' · '+car.trim,'detail','btn outline','data-id="'+esc(car.id)+'"')).join('')+'</div></details>' : '') +
    ((filters.price || filters.priceMin) && !filters.estimate ? '<p class="muted small price-filter-note">Prisfilteret bruker priser sjekket de siste 30 dagene.</p>' : '') +
    (output.cars.length ? '<div class="compact-list result-' + resultLayout() + '">' + output.cars.slice(0,count).map(car=>
      compactCar(car,garageCardNote(car),highlight,isSelectedSearchResult(car,selected,output.byModel),Boolean(filters.winterRange))).join('') + '</div>' +
      (output.cars.length > count ? labelButton('Vis flere','more','btn outline wide') : '') :
    closestResults());
}

function closestResults() {
  const serviceActive = hasServiceFilters(filters);
  const labels = {brand:'merke',body:'karosseri',fuel:'drivstoff',drive:'drivhjul',availability:'salgsstatus',
    verified:'sjekket pris',offer:'kampanje',rate:'kampanjerente',china:'kinesiske elbilmerker',
    servicePlan:'serviceplan',serviceMonths:'måneder mellom service',serviceKm:'kilometer mellom service'};
  const units = {range:'km WLTP',winterRange:'km målt vinterrekkevidde',boot:'l bagasje',tow:'kg henger',seats:'seter',
    serviceMonths:'mnd. mellom service',serviceKm:'km mellom service'};
  const options = nearbyFilters(catalog,filters);
  const suggestion = ({key,value,count,byModel})=>{
    const label = key==='estimate' ? 'Ta med prisanslag' : !value ? 'Fjern kravet til ' + labels[key] :
      key==='price' ? 'Øk budsjettet til ' + nok(Number(value)) :
      key==='priceMin' ? 'Senk minsteprisen til ' + nok(Number(value)) :
      'Tillat fra ' + measure(Number(value),units[key]);
    return '<button type="button" class="chooser" data-do="relax-filter" data-id="' + key + '" data-value="' +
      esc(value) + '"><span><strong>' + esc(label) + '</strong><small>' + resultLabel(count,byModel) +
      '</small></span>' + icon('chevron') + '</button>';
  };
  if (options.length) {
    return '<section class="panel closest-results"><h2>Ingen biler passer søket</h2>' + suggestion(options[0]) +
      (options.length>1 ? '<details class="form-details"><summary>Andre muligheter</summary>'+options.slice(1).map(suggestion).join('')+'</details>' : '') +
    labelButton(serviceActive?'Juster servicefilteret':'Juster filtre',serviceActive?'filters-service':'filters','quiet','','filter')+'</section>';
  }
  if (serviceActive) return empty('Ingen biler passer søket','Prøv et kortere intervall eller en annen serviceplan.',
    'Juster servicefilteret','filters-service','calendar');
  const constrained = hasSearchConstraints(filters);
  const searched = Boolean(filters.q.trim());
  return empty('Ingen biler passer søket',constrained ? 'Prøv med færre krav.' :
    searched ? 'Prøv bare merket eller modellnavnet.' : 'Velg hva som er viktigst for deg.',
  constrained ? 'Tøm filtre' : searched ? 'Tøm søket' : 'Åpne filtre',
  constrained ? 'clear-constraints' : searched ? 'clear-query' : 'filters','search');
}
function empty(title, body, button, action, symbol, attributes = '') {
  return '<div class="empty"><span class="empty-icon">' + icon(symbol) + '</span><h2>' + esc(title) + '</h2><p>' + esc(body) +
    '</p>' + (button ? labelButton(button, action, 'btn primary', attributes) : '') + '</div>';
}

const buyerMissing = {price:'Pris må bekreftes',range:'Rekkevidde mangler',boot:'Bagasjeromsmål mangler',
  tow:'Tilhengervekt mangler',seats:'Antall seter mangler',availability:'Tilgjengelighet må avklares'};
const buyerPriorities = [
  ['price','Lav pris','wallet'],['range','Lang rekkevidde','bolt'],
  ['space','Mye bagasjeplass','box'],['towing','Tung tilhenger','tow']
];
const budgetPresets = [350000,450000,600000];

function buyerReasons(item,needs) {
  const {car,missing} = item;
  const evidence = priceFor(car);
  const strengths = {
    price:evidence.verified && evidence.value != null ? needs.price ? 'Innenfor budsjettet' : nok(evidence.value)+' · sjekket pris' : '',
    range:!missing.includes('range') && car.range ? measure(car.range,'km WLTP') : '',
    space:!missing.includes('boot') && car.boot ? measure(car.boot,'l bagasje') : '',
    towing:!missing.includes('tow') && car.tow ? measure(car.tow,'kg hengervekt') : ''
  };
  const reasons = [...new Set([strengths[needs.priority],needs.price && strengths.price,needs.range && strengths.range,
    needs.boot && strengths.space,needs.tow && strengths.towing,needs.awd && 'Firehjulstrekk',
    needs.seats && !missing.includes('seats') && car.seats + ' seter'].filter(Boolean))];
  return (reasons.length ? '<p class="match-strength">' + icon('check') + esc(reasons.join(' · ')) + '</p>' : '') +
    (missing.length ? '<p class="match-review">' + esc(missing.map(key=>buyerMissing[key]).join(' · ')) + '</p>' : '');
}

function buyer() {
  const view = current();
  const needs = view.buyerDraft ?? journey.criteria;
  if (view.matched) return buyerResults(buyerCriteria(needs),view);
  return '<section class="section buyer-head"><h1>Bilvelger</h1><p>Velg budsjett og hva som teller mest for deg.</p></section>' +
    '<form id="buyer-form" class="section buyer-form">' +
    '<section class="buyer-panel"><h2>Budsjett</h2><div class="budget-presets" role="group" aria-label="Makspris">' +
    [0,...budgetPresets].map(value=>labelButton(value ? nok(value) : 'Ingen grense','buyer-budget','pill',
      'data-id="' + value + '" aria-pressed="' + (Number(needs.price || 0)===value) + '"')).join('') + '</div>' +
    numberField('price','Egen makspris (kr)',needs.price,'min="1" max="25000000" step="1" placeholder="F.eks. 400 000"') + '</section>' +
    '<fieldset class="buyer-panel priority-panel"><legend>Hva er viktigst?</legend><div class="priority-grid">' +
    buyerPriorities.map(([value,title,symbol])=>'<label class="priority-choice"><input type="radio" name="priority" value="' + value +
      '"' + (needs.priority===value ? ' checked' : '') + '><span>' + icon(symbol) + esc(title) + '</span></label>').join('') +
    '</div></fieldset>' +
    '<details class="buyer-panel form-details" id="buyer-extra"' + (view.buyerExtra ? ' open' : '') +
    '><summary>Krav til bilen <small id="buyer-extra-count"></small></summary><div class="form-grid">' +
    select('fuel','Drivstoff',[['','Alle'],...unique(catalog.cars.map(car => car.fuel)).map(fuel => [fuel,fuel])],needs.fuel) +
    numberField('range','Minste rekkevidde (km WLTP)',needs.range,'min="1" max="1500"') +
    numberField('boot','Minste bagasjerom (l)',needs.boot,'min="1" max="5000"') +
    numberField('tow','Minste tilhengervekt (kg)',needs.tow,'min="1" max="5000"') +
    numberField('seats','Minste antall seter',needs.seats,'min="1" max="12"') +
    '<label class="check"><input type="checkbox" name="awd" value="1"' + (needs.awd ? ' checked' : '') + '> Firehjulstrekk</label>' +
    '<label class="check full"><input type="checkbox" name="verified" value="1"' + (needs.verified ? ' checked' : '') + '> Kun sjekkede priser</label></div></details>' +
    '<div id="buyer-conflict" class="panel buyer-conflict" hidden><p role="status">Elektrisk WLTP-rekkevidde gjelder elbiler og ladbare hybrider. Velg hva du vil bruke i søket.</p>' +
    '<div>' + labelButton('Behold drivstoff','buyer-resolve','btn outline','data-id="fuel"') +
    labelButton('Behold elektrisk rekkevidde','buyer-resolve','btn outline','data-id="range"') + '</div></div>' +
    '<div class="buyer-footer"><button type="submit" class="btn primary"><span id="buyer-submit-label">Vis forslag</span>' + icon('arrow') + '</button></div></form>';
}

function buyerResults(needs,view) {
  const {confirmed,uncertain} = buyerMatches(catalog, needs);
  const adjustments = confirmed.length ? [] : buyerAdjustments(catalog,needs);
  const limit = view.buyerLimit ?? 6;
  const summary = [needs.price && 'Inntil ' + nok(needs.price),needs.fuel,
    needs.range && measure(needs.range,'km WLTP'),needs.boot && measure(needs.boot,'l bagasje'),
    needs.tow && measure(needs.tow,'kg henger'),needs.seats && 'Minst ' + needs.seats + ' seter',
    needs.awd && 'Firehjulstrekk',needs.verified && 'Sjekket pris'].filter(Boolean);
  const cards = items => '<div class="compact-list buyer-results">' +
    items.slice(0,limit).map(item=>compactCar(item.car,buyerReasons(item,needs))).join('') + '</div>';
  return '<div id="matches" tabindex="-1"><section class="section buyer-head buyer-match-head"><h1>Dine bilforslag</h1>' +
    '<p>Prioritert etter ' + esc(buyerPriorities.find(([key])=>key===needs.priority)[1].toLowerCase()) + '</p>' +
    (summary.length ? '<ul class="buyer-summary">' + summary.map(value=>'<li>' + esc(value) + '</li>').join('') + '</ul>' : '') +
    labelButton('Endre valg','buyer-edit','btn outline','','filter') +
    '</section><section class="section stack" aria-labelledby="buyer-match-count"><h2 id="buyer-match-count">' +
    (confirmed.length ? resultLabel(confirmed.length,true) + ' passer' : 'Ingen sikre treff') +
    '</h2>' + (confirmed.length ? cards(confirmed) : adjustments.length ?
      '<div class="panel buyer-adjustments"><h3>Endre ett krav</h3>' + adjustments.map(item=>
        '<button type="button" class="chooser" data-do="buyer-adjust" data-id="' + item.key +
        '"><span><strong>' + esc(item.label) + '</strong><small>' + (item.count ?
          resultLabel(item.count,true) + ' passer' : resultLabel(item.uncertain,true) + ' må avklares') +
        '</small></span>' + icon('chevron') + '</button>').join('') + '</div>' :
      '<p class="muted">' + (uncertain.length ? 'Mulige treff vises under. Prøv å justere flere krav for sikre treff.' :
        'Ingen enkelt endring gir sikre treff. Prøv å justere flere krav.') + '</p>') +
    (uncertain.length ? '<section class="buyer-uncertain"><h2>Må avklares · ' + uncertain.length +
      '</h2><p class="muted">Sjekk manglende opplysninger før du velger bil.</p>' + cards(uncertain) + '</section>' : '') +
    (confirmed.length > limit || uncertain.length > limit ? labelButton('Vis flere forslag','more','btn outline wide') : '') +
    '</section></div>';
}

function showBuyerMatches(values) {
  journey.criteria = buyerCriteria(values);
  Object.assign(current(),{buyerDraft:journey.criteria,matched:true,buyerLimit:6,scroll:0});
  save();
  render({focus:false});
  $('matches').focus();
}

let buyerPreviewTimer;
function updateBuyerForm(form, saveDraft = false) {
  const values = Object.fromEntries(new FormData(form));
  const conflict = buyerRangeConflict(values);
  $('buyer-conflict').hidden = !conflict;
  form.querySelector('[type="submit"]').disabled = conflict;
  clearTimeout(buyerPreviewTimer);
  const submitLabel = $('buyer-submit-label');
  submitLabel.textContent = 'Vis forslag';
  buyerPreviewTimer = setTimeout(()=>{
    if (!form.isConnected || conflict || form.querySelector('input:invalid')) return;
    const {confirmed,uncertain} = buyerMatches(catalog,values);
    submitLabel.textContent = confirmed.length ? 'Vis '+resultLabel(confirmed.length,true)+' som passer' :
      uncertain.length ? 'Vis '+uncertain.length+' mulige treff' : 'Se hva du kan endre';
  },saveDraft ? 180 : 0);
  const count = ['fuel','range','boot','tow','seats','awd','verified'].filter(key=>values[key]).length;
  $('buyer-extra-count').textContent = count ? count + ' valgt' : 'Valgfritt';
  for (const button of form.querySelectorAll('[data-do="buyer-budget"]')) {
    button.setAttribute('aria-pressed',String(Number(values.price || 0)===Number(button.dataset.id)));
  }
  if (saveDraft) current().buyerDraft = values;
}
function detail(car) {
  if (!car) return '<section class="section">' + empty('Bilen er ute av katalogen', 'Du finner flere modeller i biloversikten.', 'Finn bil', 'search-start', 'car') + '</section>';
  const price = priceFor(car);
  const id = 'data-id="' + esc(car.id) + '"';
  const saved = journey.favorites.includes(car.id);
  const added = journey.compare.includes(car.id);
  const test = winterTestFor(car);
  const offers = carOffers(catalog, car.id);
  const variants = modelVariants(catalog, car);
  const essentials = fieldSpecs.filter(([,key])=>['range','boot','tow'].includes(key) && car[key]!=null);
  const pictures = galleryPhotos(car);
  const lead = pictures[0];
  return '<section class="detail-head section">' +
    '<div class="detail-title"><div><p class="muted">' + esc(car.fuel + ' · ' + car.body) + '</p><h1>' + esc(carTitle(car)) + '</h1></div>' +
    '<div class="detail-icons">' + glyphButton((saved ? 'Fjern fra lagrede biler: ' : 'Lagre ') + carTitle(car),'favorite','heart',
      id+' aria-pressed="'+saved+'"') + glyphButton('Del bil','share-car','share',id) + '</div></div>' +
    '<figure class="detail-photo-figure"><div class="detail-image">' +
    (lead || imagePaths.has(car.image) ? '<button class="photo-button detail-photo" type="button" data-do="expand-photo" ' + id +
      ' aria-label="' + (pictures.length>1 ? 'Åpne bildegalleri for ' : 'Vis større bilde av ') + esc(carTitle(car)) +
      '" aria-haspopup="dialog">' + photo(lead ?? car) +
      '<span class="photo-expand">' + icon('expand') + (pictures.length>1 ? '<span>' + pictures.length + ' bilder</span>' : '') +
      '</span></button>' : photo(car)) + '</div>' +
    (lead ? '<figcaption><strong>' + esc(car.gallery.pictured) + '</strong>' +
      (car.gallery.note ? ' · ' + esc(car.gallery.note) : '') + photoCredit(lead) + '</figcaption>' :
      imagePaths.has(car.image) ? '<figcaption>' + modelImageLabel(car) + ' av modellen. Utstyr og utseende kan avvike.' +
        link('Bildekilde',car.imageSource) + '</figcaption>' : '') + '</figure><div class="detail-copy">' +
    (variants.length > 1 ? '<button type="button" class="variant-select" data-do="variants" ' + id +
      ' aria-haspopup="dialog" aria-label="Bytt variant, valgt ' + esc(car.trim) + '"><span><small>Valgt variant</small><strong>' +
      esc(car.trim) + '</strong></span><span class="variant-count">' + variants.length + ' valg</span>' + icon('chevron') + '</button>' :
      '<p class="variant">' + esc(car.trim) + '</p>') +
    '<div class="price-overview"><p class="detail-price">' + esc(priceText(car)) + '</p>' +
    '<p class="muted small">' + priceNote(price,priceProvenance(price)) + '</p>' +
    '<details class="price-source-details"><summary>Pris og vilkår</summary>' +
    (car.deliveryContext ? '<p class="muted small">' + esc(car.deliveryContext) + '</p>' : '') +
    link('Kilde for pris',price.source) + labelButton('Meld prisfeil','report','quiet',id+' data-field="price"','flag') + '</details></div>' +
    (essentials.length ? '<dl class="detail-essentials" aria-label="Nøkkeltall">'+
      essentials.map(([label,key,unit])=>'<div><dt>'+icon({range:'road',boot:'box',tow:'tow'}[key])+label+'</dt><dd>'+esc(displaySpec(car,key,unit))+'</dd></div>').join('')+
      '</dl>' : '') +
    '<div class="detail-actions detail-comparison">'+
    labelButton('Åpne sammenligning','my-comparison','btn primary',id+(added ? '' : ' hidden'),'compare')+
    labelButton(added ? 'Fjern fra sammenligning' : 'Sammenlign bil','compare-toggle',added ? 'btn outline' : 'btn primary',
      id+' aria-pressed="'+added+'"',added ? 'close' : 'compare')+'</div></div></section>'+
    '<section class="section purchase-tools" aria-labelledby="purchase-heading"><h2 id="purchase-heading">Planlegg kjøpet</h2><div>'+
    labelButton('Eierkostnad','cost','tool-row',id,'wallet') + labelButton('Prøvekjøring','drive','tool-row',id,'calendar') +
    labelButton('Mine forhandlertilbud' + (journey.quotes[car.id]?.length ? ' ('+journey.quotes[car.id].length+')' : ''),
      'quotes','tool-row',id,'box') + '</div></section>' +
    '<div class="section">'+servicePanel(car,link('Se servicekilden',car.serviceSource),icon('calendar'))+'</div>'+
    '<section class="section"><details class="panel" id="vehicle-specs"><summary>Alle spesifikasjoner</summary><dl class="specs">' + fieldSpecs.map(([label, key, unit]) =>
      '<div class="reportable"><dt>' + label + '</dt><dd>' + esc(displaySpec(car,key,unit)) + '</dd>' +
      glyphButton('Meld feil om '+label,'report','flag',id+' data-field="'+key+'"') + '</div>').join('') + '</dl>' +
    link('Teknisk kilde',car.specSource || car.maker) + link('Kilde for mål',car.dimensionsSource) +
    link('Kilde for ladetid',car.chargeTimeSource) + '</details></section>' +
    '<section class="section"><details class="panel"><summary>Utstyr <small class="equipment-status">' +
    (car.equipment?.length ? 'Dokumenterte opplysninger' : 'Utstyr må bekreftes') + '</small></summary>' +
    (car.equipment?.length ? '<dl class="specs">' +
      car.equipment.map(item=>'<div><dt>' + esc(item.label) + '</dt><dd>' +
        esc(item.status === 'standard' ? 'Standard' : item.status === 'extra' ? (item.price == null ? 'Tilvalg' : nok(item.price)) :
          item.status === 'unavailable' ? 'Utilgjengelig' : 'Avklar med forhandler') + '</dd></div>').join('') +
      '</dl><p class="muted small">Sjekk at utstyret i bestillingen stemmer med opplysningene for varianten.</p>' +
      link('Kilde for utstyr',car.equipmentSource) :
      '<p class="muted">Be forhandleren om en utstyrsliste for '+esc(car.trim)+'.</p>' +
      link('Sjekk hos bilmerket eller forhandleren',car.source || car.maker || car.specSource)) +
    '</details></section>' +
    (test ? '<section class="section"><h2>' + icon('snow') + ' Vintertest</h2>' + winterCard(car,test) + '</section>' : '') +
    garageSection([car]) +
    (offers.length ? '<section class="section stack"><h2>Aktuelle kampanjer</h2>' +
      offers.map(offer=>campaignCard(offer,car)).join('') + '</section>' : '');
}

function campaignCard(offer,car) {
  const evidence=priceEvidence(offer);
  const cashPrice=priceFor(car);
  const rate=offer.kind==='Rente';
  const loanPrice=offer.financePrice==null?'Må bekreftes':nok(offer.financePrice);
  const facts=rate ? [
    ['Oppført kontantpris',cashPrice.value==null?'Avventes':nok(cashPrice.value)+(cashPrice.verified?'':' · må bekreftes')],
    ['Bilpris med kampanjelån',loanPrice],
    ['Minste egenkapital',pct(offer.minDeposit)]
  ] : [];
  const figures=rate ? '<p><strong>'+pct(offer.rate)+'</strong> nominell rente i '+offer.months+
    ' måneder · deretter '+pct(offer.afterRate)+'</p><p class="muted small">Effektiv rente i eksemplet '+pct(offer.effective)+'</p>'+
    '<dl class="campaign-facts">'+facts.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>' :
    offer.kind==='Pris' ? '<p><strong>'+nok(offer.price)+'</strong></p>' : '';
  return '<article class="panel campaign-panel"><h3>'+esc(offer.title)+'</h3>'+figures+
    '<p class="muted small">Til '+dateLabel(offer.end)+' · '+(evidence.verified?'Sjekket hos bilmerket':'Vilkår må bekreftes')+'</p>'+
    '<details><summary>Kilde og vilkår</summary><p>'+esc(offer.terms)+'</p>'+
    link('Se vilkårene hos kilden',offer.source)+'</details></article>';
}

function winterCard(car,test) {
  const {series}=test;
  const {rangeLabel,range,charge}=winterResult(test);
  const results = '<dl class="winter-values"><div><dt>' + rangeLabel +
    '</dt><dd>' + esc(range) + '</dd></div>' +
    (test.wltpKm ? '<div><dt>Oppgitt WLTP</dt><dd>' + esc(measure(test.wltpKm,'km')) + '</dd></div>' : '') +
    '<div><dt>Ladetid 10–80 %</dt><dd>' + esc(charge) + '</dd></div></dl>' +
    '<p class="test-variant muted small">Testet variant · ' + esc(test.variant) + '</p>' +
    '<details><summary>Kilder og testforhold</summary>' +
    [series.rangeWeather,series.rangeMethod,test.rangeNote,series.chargeWeather,series.chargeMethod].filter(Boolean)
      .map(text=>'<p class="muted">' + esc(text) + '</p>').join('') +
    link(series.label,test.source || series.resultsSource) +
    link('Metode for rekkevidde',series.rangeMethodSource) +
    link('Metode for ladetid',series.chargeMethodSource) +
    link('Mer om testbilen',test.rangeSource) + '</details>';
  return test.carId === car.id ? '<div class="panel winter-panel">' + results + '</div>' :
    '<details class="panel winter-panel winter-related"><summary>Test av en annen utgave<small>'+esc(test.variant)+'</small></summary>' + results + '</details>';
}

function garageSection(cars, expanded = false) {
  if (!cars.some(car=>car.lengthMm != null || car.mirrorWidthMm != null)) return '';
  return '<section class="section"><details class="panel"' + (expanded ? ' open' : '') + '><summary>Passer bilen i garasjen?</summary>' +
    '<p class="muted">Mål fri lengde og den smaleste åpningen. Bredde gjelder med speil ute.</p>' +
    '<form id="garage-form" class="form-grid" data-cars="' + esc(cars.map(car=>car.id).join(',')) + '">' +
    numberField('length','Fri lengde (cm)',journey.garage.length,'min="1" max="5000" step="0.1"') +
    numberField('width','Fri bredde (cm)',journey.garage.width,'min="1" max="5000" step="0.1"') +
    '<button type="submit" class="btn outline full">Sjekk mål</button></form>' +
    '<div id="garage-result" role="status"></div><p class="muted small">Sett av plass til dører og manøvrering.</p></details></section>';
}

const garageSpace = value => value == null ? 'Mål mangler' :
  value < 0 ? measure(-value,'cm') + ' for lite' : value === 0 ? 'Ingen klaring' : measure(value,'cm') + ' klaring';

function garageCardNote(car) {
  const fit = savedGarageFit(car,journey.garage);
  if (!fit) return '';
  const heading = ['Garasjesjekk',fit.insufficient && 'For lite plass',fit.missing && 'Mål mangler'].filter(Boolean).join(' · ');
  return '<div class="garage-card-note"><strong>' + heading + '</strong><p>' +
    fit.checks.map(([name,value])=>(name==='length' ? 'Lengde' : 'Bredde med speil')+': '+esc(garageSpace(value))).join(' · ') +
    '</p></div>';
}

function showGarage() {
  const result = $('garage-result');
  if (!result) return;
  const {length,width} = journey.garage;
  if (!length && !width) { result.textContent='Skriv inn minst ett mål.'; return; }
  result.innerHTML = carsFor($('garage-form').dataset.cars.split(',')).map(car=>{
    const clearance = garageClearance(car,{length,width});
    return '<div class="garage-result"><strong>' + esc(carTitle(car) + ' · ' + car.trim) + '</strong>' +
      '<dl>'+[['Lengde',length,clearance.length],['Bredde med speil',width,clearance.width]].filter(([,entered])=>entered).map(([label,,value])=>
        '<div><dt>'+label+'</dt><dd'+(value!=null && value<0 ? ' class="too-small"' : '')+'>'+esc(garageSpace(value))+'</dd></div>').join('')+'</dl>'+
      link('Kilde for mål',car.dimensionsSource || car.specSource) + '</div>';
  }).join('');
}

function segmentBar(action, entries, active, label) {
  return '<div class="segmented" role="group" aria-label="' + esc(label) + '">' + entries.map(([id,title,count])=>
    '<button type="button" class="segment" data-do="'+action+'" data-id="'+id+'" aria-pressed="'+(active===id)+'"'+
      (count==null ? '' : ' aria-label="'+esc(title+' ('+count+')')+'"')+'>'+esc(title)+
      (count==null ? '' : ' <span class="segment-count" aria-hidden="true">'+count+'</span>')+'</button>').join('')+'</div>';
}

const compareSections = [['numbers','Nøkkeltall'],['service','Service'],['winter','Vintertest'],['garage','Garasjesjekk']];

function comparisonNumbers(cars, technical = false) {
  const dimensions = ['lengthMm','widthMm','mirrorWidthMm'];
  const rows = [
    ...(technical
      ? [['Priskilde',car=>priceProvenance(priceFor(car)),car=>'<small>'+esc(priceProvenance(priceFor(car)))+'</small>'+link('Priskilde',priceFor(car).source)]]
      : [['Kjøpspris',car=>{const price = priceFor(car); return price.value+' '+priceStatus(price);},car=>'<strong>'+esc(priceText(car))+'</strong><small>'+esc(priceStatus(priceFor(car)))+'</small>'],
        ['Serviceintervall',serviceComparisonLabel,car=>'<strong>'+esc(serviceComparisonLabel(car))+'</strong>']]),
    ...fieldSpecs.filter(([,key])=>dimensions.includes(key)===technical).map(([label,key,unit])=>[label,car=>car[key],
      car=>car[key]==null ? '<span class="muted">Mangler</span>' : '<strong>'+esc(displaySpec(car,key,unit))+'</strong>'])
  ];
  const visible = cars.length>1 && current().differences ? rows.filter(([,read])=>new Set(cars.map(car=>read(car)??null)).size > 1) : rows;
  if (!visible.length) return '<p class="muted">De registrerte tallene er like.</p>';
  const cols = cars.length===3 ? ' three' : cars.length===1 ? ' one' : '';
  const identicalNames = new Set(cars.map(carTitle)).size < cars.length;
  return visible.map(([label,,display])=>'<section class="compare-metric"><h3>' + label + '</h3><dl class="compare-values' + cols + '">' +
    cars.map(car=>'<div><dt>' + esc(carTitle(car)) + (identicalNames ?
      '<small>'+esc(car.trim)+'</small>' : '') + '</dt><dd>' + display(car) + '</dd></div>').join('') +
    '</dl></section>').join('');
}

function comparisonContent(cars) {
  const section = current().compareSection ?? 'numbers';
  if (section === 'service') {
    return '<section class="section stack" aria-labelledby="compare-service-heading"><h2 id="compare-service-heading">Serviceintervall</h2>' +
      '<div class="compare-service-list">'+cars.map(car=>'<article class="panel">'+
      '<h3>'+esc(carTitle(car))+'</h3><p class="muted small">'+esc(car.trim)+'</p>'+
      '<p class="compare-service-value">'+esc(serviceComparisonLabel(car))+'</p>'+
      (car.serviceNote?'<p class="muted small">'+esc(car.serviceNote)+'</p>':'')+
      link('Se servicekilden',car.serviceSource)+'</article>').join('')+'</div></section>';
  }
  if (section === 'winter') {
    return '<section class="section stack" aria-label="Vintertest">' +
      (differentWinterConditions(cars) ? '<p class="muted small">Bilene ble testet under ulike forhold.</p>' : '') + cars.map(car=>{
      const test = winterTestFor(car);
      return '<div><h2 class="car-section-title">' + esc(carTitle(car) + ' · ' + car.trim) + '</h2>' +
        (test ? winterCard(car,test) : '<p class="panel muted">Vintertest mangler for denne varianten.</p>') + '</div>';
    }).join('') + '</section>';
  }
  if (section === 'garage') {
    return garageSection(cars,true) || '<section class="section"><p class="panel muted">Garasjemål mangler for de valgte bilene.</p></section>';
  }
  return '<section class="section" aria-label="Nøkkeltall"><details class="panel" id="compare-all"'+
    (current().allNumbersOpen ? ' open' : '')+'><summary>Vis alle nøkkeltall</summary>' +
    (cars.length > 1 ? '<label class="check"><input id="only-differences" type="checkbox"' +
      (current().differences ? ' checked' : '') + '> Vis bare forskjeller</label>' : '') +
    '<div id="compare-numbers">' + comparisonNumbers(cars) + '</div>' +
    '<details id="compare-specs" class="panel specs-details"' + (current().specsOpen ? ' open' : '') +
    '><summary>Flere spesifikasjoner og priskilder</summary><div id="compare-technical">' +
    comparisonNumbers(cars,true) + '</div></details></details></section>';
}

function differenceChart({car, difference, values}) {
  const maximum = Math.max(...values.map(item=>item.value));
  return '<p class="difference-value">'+esc(difference)+'</p><p class="difference-winner">'+esc(carTitle(car)+' · '+car.trim)+'</p>' +
    '<dl class="metric-bars">'+values.map(item=>'<div><dt>'+esc(carTitle(item.car))+'<small>'+esc(item.car.trim)+'</small></dt>' +
      '<dd><strong>'+esc(item.formatted)+'</strong><meter aria-hidden="true" min="0" max="'+maximum+'" value="'+item.value+'"'+
      (item.car.id===car.id ? ' class="leading"' : '')+'></meter></dd></div>').join('')+'</dl>';
}

function comparison() {
  const shared = Boolean(current().sharedIds);
  const ids = compareIds();
  const cars = carsFor(ids);
  const missing = ids.filter(id=>!byId.has(id));
  const missingItems = missing.length ? '<div class="panel stack"><p>Varianter ute av katalogen</p>' +
    missing.map(id=>shared ? '<p>'+esc(id.replaceAll('-',' '))+'</p>' :
      labelButton('Fjern ' + id.replaceAll('-',' '),'compare-toggle','btn outline','data-id="' + esc(id) + '"')).join('') +
    '</div>' : '';
  const head = '<section class="section page-head comparison-head"><h1>' + (shared ? 'Delt sammenligning' : 'Sammenlign') +
    '</h1>' + (ids.length ? '<p class="selection-count">' + ids.length + ' av 3 biler valgt</p>' : '') + '</section>';
  if (!cars.length) return head + '<section class="section">' + missingItems +
    (shared ? empty('Ingen biler tilgjengelig','Åpne din egen sammenligning for å fortsette.','Min sammenligning','leave-shared','compare') :
      empty('Hvilke biler vurderer du?','Legg til opptil tre varianter for å se forskjellene.',ids.length<3 ? 'Legg til bil' : '',
        'compare-picker','compare','aria-haspopup="dialog"')) + '</section>';
  const add = !shared && ids.length < 3 ? labelButton(cars.length===1 ? 'Velg bil å sammenligne med' : 'Legg til en tredje bil','compare-picker',cars.length===1 ? 'btn primary' : 'btn outline','aria-haspopup="dialog"','plus') : '';
  const prices = new Map(cars.map(car=>[car.id,priceFor(car)]));
  const facts = comparisonFacts(cars,prices);
  const section = current().compareSection ?? 'numbers';
  const priceNote = comparisonPriceNote(cars,prices);
  const selectedFact = facts.find(item=>item.label===current().factLabel) ?? facts[0];
  const factsPanel = cars.length>1 && section==='numbers' ? '<section class="section compare-highlights" aria-labelledby="compare-highlights-title">' +
    '<h2 id="compare-highlights-title">Viktige forskjeller</h2>' + (selectedFact ?
      '<div class="difference-panel">' + (facts.length>1 ? '<label class="metric-select"><span class="visually-hidden">Velg nøkkeltall</span>' +
        '<select id="compare-fact">' + facts.map(fact=>'<option'+(fact===selectedFact?' selected':'')+'>'+esc(fact.label)+'</option>').join('') +
        '</select></label>' : '<p class="metric-label">'+esc(selectedFact.label)+'</p>') +
      '<div id="difference-chart">'+differenceChart(selectedFact)+'</div></div>' :
      '<p class="muted">Åpne nøkkeltall for å se hvor bilene er like eller hvor tall mangler.</p>') +
    (priceNote ? '<p class="muted small compare-data-note">' + esc(priceNote) + '</p>' : '')+'</section>' : '';
  const selection = '<section class="section compare-selection" aria-label="Valgte biler"><ul class="compare-picks">' + cars.map(car=>'<li><button class="pick-open" type="button" data-do="detail" data-id="' +
    esc(car.id) + '"><span class="pick-photo">' + photo(car) + '</span><span><strong>' + esc(carTitle(car)) +
    '</strong><small>' + esc(car.trim) + '</small></span></button>' +
    (shared ? '' : glyphButton('Fjern ' + carTitle(car)+' · '+car.trim,'compare-toggle','close','data-id="'+esc(car.id)+'"')) + '</li>').join('') +
    '</ul>' + missingItems + (shared ? labelButton('Min sammenligning','leave-shared','btn outline') : add) + '</section>';
  return head + selection + '<section class="section compare-sections">' +
    segmentBar('compare-section',compareSections,section,'Sammenligning etter tema') + '</section>' +
    factsPanel + (section==='numbers' ? '' : comparisonContent(cars)) +
    '<section class="section"><div class="compare-actions compare-primary">' +
    labelButton(cars.length > 1 ? 'Sammenlign eierkostnad' : 'Beregn eierkostnad','cost',cars.length > 1 ? 'btn primary' : 'btn outline','','wallet') +
    '</div></section>' + (section==='numbers' ? comparisonContent(cars) : '') +
    '<section class="section compare-actions" aria-label="Deling">' +
    labelButton('Del sammenligning','share-compare','btn outline','','share') +
    labelButton('Del kjøpsoppsummering','purchase-summary','quiet') + '</section>';
}

function comparePicker() {
  const selected = new Set(journey.compare);
  const saved = carsFor(journey.favorites).filter(car=>!selected.has(car.id));
  const savedIds = new Set(saved.map(car=>car.id));
  const recent = carsFor(journey.recent).filter(car=>!selected.has(car.id) && !savedIds.has(car.id));
  const chosen = carsFor(journey.compare);
  const suggestions = comparisonSuggestions(catalog,chosen,[...saved,...recent],$('results') ? filters : {});
  const group = (heading,cars)=>cars.length ? '<section class="compare-picker-group"><h3>'+heading+
    '</h3>'+compareOptions(cars)+'</section>' : '';
  openSheet(selected.size===1 ? 'Velg bil nummer to' : 'Legg til bil',
    (chosen.length===1 ? '<p class="picker-anchor">'+icon('check')+'<span>'+esc(carTitle(chosen[0])+' · '+chosen[0].trim)+'</span></p>' : '')+
    '<div class="picker-search"><label for="compare-query">Søk etter merke, modell eller variant</label>'+
    '<input type="search" id="compare-query" maxlength="160" autocomplete="off" placeholder="F.eks. Kia EV3" aria-controls="compare-hits"></div>'+
    '<p class="muted small" id="compare-hit-count" role="status"></p><div id="compare-hits"></div>'+
    '<div id="compare-shortcuts">'+group(selected.size ? 'Lignende biler' : 'Biler i salg',suggestions)+group('Lagrede biler',saved)+group('Nylig vist',recent)+'</div>'+
    labelButton('Utforsk hele katalogen','search-start','quiet','','search'));
  if (!suggestions.length && !saved.length && !recent.length) $('compare-query').focus();
}

function compareOptions(cars) {
  return '<ul class="picker-options">'+cars.map(car=>{
    const price = priceFor(car);
    const facts = [price.verified && price.value!=null ? nok(price.value) : '',car.range ? measure(car.range,'km WLTP') : ''].filter(Boolean);
    return '<li><button type="button" data-do="compare-add" data-id="'+esc(car.id)+'">'+
      '<span class="draft-photo">'+photo(car)+'</span><span><strong>'+esc(carTitle(car))+'</strong><small>'+esc(car.trim)+'</small>'+
      (facts.length ? '<small class="picker-facts">'+esc(facts.join(' · '))+'</small>' : '')+'</span>'+
      icon('plus')+'</button></li>';
  }).join('')+'</ul>';
}

function updateCompareHits(limit = 8) {
  const query = $('compare-query').value.trim();
  const results = $('compare-hits');
  $('compare-shortcuts').hidden = Boolean(query);
  const selected = new Set(journey.compare);
  const matches = query ? mobileResults(catalog,{q:query,sort:'price',show:'variants'}).cars : [];
  const available = matches.filter(car=>!selected.has(car.id));
  $('compare-hit-count').textContent = !query ? '' : available.length ? resultLabel(available.length,false)+' å velge mellom' :
    matches.length ? 'Alle treffene er allerede valgt.' : 'Ingen treff. Prøv bare merket eller modellnavnet.';
  results.innerHTML = available.length ? compareOptions(available.slice(0,limit))+
    (available.length>limit ? labelButton('Vis flere varianter','compare-more','btn outline wide','data-limit="'+(limit+8)+'"') : '') : '';
}

function calculationRow(action,id,car,title,caption,note = '') {
  return '<li><button class="draft-row" type="button" data-do="'+action+'" data-id="'+esc(id)+'">'+
    '<span class="draft-photo">'+photo(car)+'</span><span><strong>'+esc(title)+'</strong><small>'+esc(caption)+'</small>'+
    (note ? '<small>'+esc(note)+'</small>' : '')+'</span>'+icon('chevron')+'</button></li>';
}

function calculationList(drafts,savedCars) {
  const unavailable = costDrafts.size>drafts.length || Object.keys(journey.costs).length>savedCars.length;
  const notice = unavailable ? '<p class="muted small">Beregninger for varianter utenfor katalogen vises når variantene er tilbake.</p>' : '';
  if (!drafts.length && !savedCars.length) return empty('Ingen beregninger ennå',
    'Åpne Eierkostnad på en bil. Her finner du både kladder og beregninger du har lagret.','Finn bil','find-more','wallet') + notice;
  const pending = drafts.map(draft=>{
    const cars = carsFor(draft.ids);
    const title = cars.length > 1 ? 'Sammenligning av '+cars.length+' varianter' : carTitle(cars[0]);
    const caption = cars.length > 1 ? cars.map(car=>carTitle(car)+' · '+car.trim).join(' / ') : cars[0].trim;
    return calculationRow('resume-draft',draft.key,cars[0],title,caption,draft.missing ? draft.missing+' ute av katalogen' : '');
  });
  const saved = savedCars.map(car=>calculationRow('saved-calculation',car.id,car,carTitle(car),car.trim));
  const group = (title,rows)=>rows.length ? '<section class="calculation-group"><h2>'+title+'</h2><ul class="draft-list">'+rows.join('')+'</ul></section>' : '';
  return group('Påbegynte beregninger',pending)+group('Lagrede beregninger',saved)+notice;
}

function saved() {
  const cars = carsFor([...journey.favorites].reverse());
  const related = [...new Set([...journey.favorites,...Object.keys(journey.notes),
    ...Object.keys(journey.quotes).filter(id=>journey.quotes[id].length)])].filter(id=>{
    if (journey.favorites.includes(id)) return !byId.has(id);
    const note = journey.notes[id];
    return Boolean(note?.text || note?.checks.length || journey.quotes[id]?.length);
  });
  const section = current().savedSection ?? 'cars';
  const drafts = resumableCostDrafts(costDrafts,byId);
  const savedCosts = carsFor(Object.keys(journey.costs).reverse());
  const importLink = labelButton('Importer sikkerhetskopi','backup-import','quiet empty-import');
  const hasHunt = hasHuntData(journey,[...costDrafts]);
  const searches = journey.searches.length ? '<ul class="saved-searches">' +
    journey.searches.map((item,index)=>'<li>' + labelButton(item.label,'open-search','btn outline','data-id="' + index + '"','search') +
      glyphButton('Fjern søk ' + item.label,'remove-search','close','data-id="' + index + '"') + '</li>').join('') + '</ul>' :
    empty('Ingen lagrede søk','Lagre et søk for å åpne samme bilutvalg igjen.','Finn bil','find-more','search')+importLink;
  const carList = (cars.length ? '<div class="compact-list">' + cars.map(car=>{
    const note = journey.notes[car.id];
    const offers = journey.quotes[car.id] ?? [];
    const activeOffers = offers.filter(quote=>activeQuote(quote));
    const nextDeadline = activeOffers.map(quote=>quote.until).filter(Boolean).sort()[0];
    const offerNote = nextDeadline ? 'Neste tilbudsfrist '+dateLabel(nextDeadline) :
      offers.length && !activeOffers.length ? (offers.length===1 ? 'Tilbudet er utløpt' : 'Alle tilbudene er utløpt') : '';
    const hasDetails = Boolean(note?.text.trim() || note?.checks.length);
    const id = 'data-id="' + esc(car.id) + '"';
    return compactCar(car,
      labelButton(offers.length ? offers.length + ' tilbud' : 'Legg inn tilbud', offers.length ? 'quotes' : 'edit-quote','btn outline',id,'wallet') +
      labelButton(hasDetails ? 'Notater' : 'Prøvekjøring','drive','btn outline',id,'calendar') +
      (offerNote ? '<p class="saved-deadline">'+icon('calendar')+esc(offerNote)+'</p>' : '') + watchSummary(car));
  }).join('') + '</div>' : related.length ? '' : empty('Ingen biler lagret ennå','Trykk på hjertet ved en bil for å finne den igjen her.','Finn bil','find-more','heart')+importLink) +
    (related.length ? '<section class="saved-records"><h2>Andre biler i biljakten</h2>'+related.map(id=>{
      const car = byId.get(id);
      const note = journey.notes[id];
      const offers = journey.quotes[id]?.length ?? 0;
      const attrs = 'data-id="'+esc(id)+'"';
      return '<article class="panel"><h3>'+esc(car ? carTitle(car) : id.replaceAll('-',' '))+'</h3><p class="muted small">'+
        esc(car ? car.trim : 'Varianten er ute av katalogen')+'</p><div class="record-actions">'+
        (offers ? labelButton(offers+' tilbud','quotes','btn outline',attrs,'wallet') : '')+
        (note?.text || note?.checks.length ? labelButton('Prøvekjøring og notater','drive','btn outline',attrs,'calendar') : '')+
        (!car && journey.favorites.includes(id) ? labelButton('Fjern fra lagrede biler','favorite','quiet',attrs) : '')+'</div></article>';
    }).join('')+'</section>' : '');
  return '<section class="section page-head saved-head"><h1>Lagret</h1>' +
    segmentBar('saved-section',[['cars','Biler',cars.length+related.length],['searches','Søk',journey.searches.length],
      ['drafts','Beregninger',drafts.length+savedCosts.length]],section,'Lagret innhold') +
    '</section><section class="section saved-content" aria-label="' + ({searches:'Lagrede søk',drafts:'Beregninger'}[section] ?? 'Lagrede biler') + '">' +
    (section==='drafts' ? calculationList(drafts,savedCosts) : section==='searches' ? searches : carList) + '</section><section class="section">' +
    '<details class="saved-tools backup-panel" id="backup-panel"'+(current().managementOpen ? ' open' : '')+
    '><summary>Arkiv og sikkerhetskopi</summary><div class="panel saved-management"><section><h2>Sikkerhetskopi</h2>' +
    '<label class="check"><input id="backup-private" type="checkbox"'+(current().backupPrivate ? ' checked' : '')+
    '> Ta med notater, tilbud, lagrede beregninger og arkiv</label>' +
    '<div class="detail-actions">' + labelButton('Lagre fil','backup-export','btn outline') +
    labelButton('Importer fil','backup-import','btn outline') + '</div>' +
    '<input id="backup-file" type="file" accept=".json,application/json" hidden></section>'+
    '<section><h2>Biljakter og arkiv</h2><div class="detail-actions">' +
    (journey.archives.length ? labelButton('Åpne arkiv ('+journey.archives.length+')','archives','btn outline','','calendar') : '') +
    (hasHunt ? labelButton('Arkiver og start på nytt','archive','btn outline','','calendar') : '') +
    '</div>'+(!journey.archives.length && !hasHunt ? '<p class="muted small">Ingen arkiverte biljakter.</p>' : '') +
    '</section></div></details></section>';
}

function watchSummary(car) {
  const watch = journey.priceWatches[car.id];
  if (!watch) return '';
  const {first,latest} = watch;
  const difference = latest.value-first.value;
  const currentPrice = priceFor(car);
  const label = difference ? nok(Math.abs(difference)) + (difference<0 ? ' lavere' : ' høyere') + ' siden lagring' :
    'Prishistorikk';
  return '<details class="saved-price-watch"><summary>' + esc(currentPrice.verified ? label : 'Sist verifiserte pris') +
    '</summary><div><p>Ved første prissjekk · ' + esc(nok(first.value)+' · '+dateLabel(first.checked)) + '</p>' +
    link('Kilde for første pris',first.source) +
    '<p>Siste verifiserte pris · ' + esc(nok(latest.value)+' · '+dateLabel(latest.checked)) + '</p>' +
    link('Kilde for siste pris',latest.source) + '</div></details>';
}

function drive(id, car) {
  const note = journey.notes[id] ?? savedNote(null);
  const title = car ? carTitle(car) : id.replaceAll('-',' ');
  return '<section class="section page-head"><h1>Prøvekjøring</h1><div class="drive-vehicle">' +
    (car ? '<span class="drive-photo">'+photo(car)+'</span>' : '')+'<div><strong>'+esc(title)+'</strong>'+
    (car ? '<small>'+esc(car.trim)+'</small>' : '')+'</div>'+reminderAction(id,'drive')+'</div></section>' +
    '<section class="section"><form id="drive-form" class="panel stack"><div class="section-head"><h2>Sjekkliste</h2><span class="progress-count" id="drive-progress">' +
    note.checks.length + ' av ' + checklist.length + '</span></div><progress id="drive-meter" aria-label="Fullførte sjekkpunkter" value="' +
    note.checks.length + '" max="' + checklist.length + '"></progress><div id="drive-next">'+driveStep(note.checks)+'</div>' +
    '<details id="drive-checklist" class="form-details"><summary>Se hele sjekklisten</summary>' +
    checklist.map(([key,label]) => '<label class="check"><input type="checkbox" name="checks" value="' + key + '"' +
      (note.checks.includes(key) ? ' checked' : '') + '> ' + esc(label) + '</label>').join('') + '</details>' +
    '<label class="drive-notes">Egne notater<textarea name="note" rows="3" maxlength="2000" placeholder="Hva vil du huske om bilen?">' + esc(note.text) + '</textarea></label>' +
    '<p class="muted small" id="drive-save-status" role="status">Lagres automatisk på enheten.</p><button type="submit" class="btn primary">Ferdig</button></form>' +
    labelButton('Forhandlertilbud','quotes','btn outline wide','data-id="' + esc(id) + '"','wallet') + '</section>';
}

function driveStep(checks) {
  const next = checklist.find(([key])=>!checks.includes(key));
  const topics = {comfort:'Sittestilling og sikt',space:'Plass i bilen',drive:'På veien',parking:'Parkering',controls:'Betjening',offer:'Forhandlertilbud'};
  return next ? '<div class="drive-step"><h3>'+esc(topics[next[0]])+'</h3><p>'+esc(next[1])+'</p>' +
    labelButton('Marker som gjort','drive-next','btn outline','data-id="'+next[0]+'" aria-label="Marker '+esc(topics[next[0]])+' som gjort"','check')+'</div>' :
    '<p class="drive-complete">'+icon('check')+'Alle sjekkpunktene er fullført.</p>';
}

function refreshDriveStep(form) {
  const checks = [...form.querySelectorAll('[name="checks"]:checked')].map(field=>field.value);
  $('drive-progress').textContent = checks.length+' av '+checklist.length;
  $('drive-meter').value = checks.length;
  $('drive-next').innerHTML = driveStep(checks);
}

function quoteFor(id, quoteId) {
  const offers = (journey.quotes[id] ?? []).filter(quote=>activeQuote(quote));
  return quoteId ? offers.find(item=>item.id===quoteId) : offers[0];
}

function reminderAction(id,kind,quote) {
  const key = kind + '.' + id + (quote ? '.' + quote.id : '');
  const reminder = journey.reminders[key];
  const active = reminder?.at > Date.now();
  return '<div class="reminder-action">' +
    labelButton(active ? 'Endre påminnelse' : 'Sett påminnelse','reminder','btn outline',
      'data-id="'+esc(id)+'" data-key="'+esc(key)+'"','calendar') +
    (active ? '<small>'+esc(reminderDate(reminder.at))+'</small>' : '') + '</div>';
}
const reminderDate = at => new Intl.DateTimeFormat('nb-NO',{dateStyle:'medium',timeStyle:'short'}).format(at);
const tiresLabels = {included:'Inkludert',extra:'Tillegg',unknown:'Uavklart'};

function quoteAmountNote(quote) {
  const missing = unknownQuoteCosts(quote);
  return missing.length ? 'Sum med kjente beløp. Avklar '+missing.join(' og ')+'.' : 'Levert med valgte tillegg';
}

function quotePage(id,car) {
  const offers = journey.quotes[id] ?? [];
  const earliest = fastestOffer(offers);
  return '<section class="section page-head"><h1>Forhandlertilbud</h1><p>' +
    esc(car ? carTitle(car)+' · '+car.trim : id.replaceAll('-',' ')) + '</p></section><section class="section stack">' +
    (offers.length ? '<div class="quote-grid">' + offers.map((quote,index)=>{
      const row = (label,value) => '<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>';
      return '<article class="panel quote-card"><div class="section-head"><h2>' + esc(quote.dealer || 'Tilbud '+(index+1)) +
        '</h2>' + glyphButton('Rediger ' + (quote.dealer || 'tilbud '+(index+1)),'edit-quote','filter',
          'data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"') + '</div><p class="quote-amount-label">Tilbudssum</p><p class="quote-total">' + esc(nok(quoteTotal(quote))) +
        '</p><p class="muted small">' + quoteAmountNote(quote) + '</p>' +
        '<p class="quote-delivery'+(earliest && quote.delivery===earliest && activeQuote(quote) ? ' earliest' : '')+'">' + icon('calendar') +
        esc(quote.delivery ? 'Levering '+dateLabel(quote.delivery) : 'Levering uavklart') +
        (earliest && quote.delivery===earliest && activeQuote(quote) ? '<small>Tidligst oppgitt</small>' : '')+'</p><p class="quote-deadline'+(quote.until && !activeQuote(quote) ? ' expired' : '')+'">'+
        esc(quote.until ? (activeQuote(quote) ? 'Gyldig til ' : 'Utløpt ')+dateLabel(quote.until) : 'Gyldighet uavklart')+'</p>'+
        '<details class="quote-terms"><summary>Pris og tillegg</summary><dl class="specs">' +
        row('Pris fra forhandler',nok(quote.price)) + row('Gebyrer i tillegg',quote.fees===null ? 'Ikke oppgitt' : nok(quote.fees)) +
        row('Vinterhjul',tiresLabels[quote.tires]+(quote.tiresPrice!==null ? ' · '+nok(quote.tiresPrice) : ''))+'</dl></details>'+
        (quoteQuestions(quote).length ? labelButton('Spør forhandleren','dealer-questions','quiet','data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"') : '') +
        (car && activeQuote(quote) ? labelButton('Beregn med dette tilbudet','cost-from-quote','btn outline',
          'data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'" aria-label="'+
          esc('Beregn med tilbud fra '+(quote.dealer || 'forhandler '+(index+1))+' · '+nok(quoteTotal(quote)))+'"','wallet') : '') +
        (quote.until && activeQuote(quote) ? reminderAction(id,'quote',quote) : '') +
        labelButton('Del kjøpsoppsummering','purchase-summary','quiet','data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"')+'</article>';
    }).join('') + '</div>' : empty('Ingen tilbud ennå','Legg inn forhandlerens pris, vinterhjul og gebyrer for å se hva bilen koster levert.',
      'Legg til tilbud','edit-quote','wallet','data-id="'+esc(id)+'"') +
      labelButton('Spør forhandleren','dealer-questions','quiet','data-id="'+esc(id)+'"')) +
    (offers.length && offers.length < quoteLimit ? labelButton('Legg til tilbud','edit-quote','btn primary wide','data-id="'+esc(id)+'"') : '') +
    (car && offers.filter(quote=>activeQuote(quote)).length>1 ? labelButton('Beregn eierkostnad','cost','btn outline wide','data-id="'+esc(id)+'"','wallet') : '') +
    '</section>';
}

function quoteEditor(id,quoteId) {
  const quote = (journey.quotes[id] ?? []).find(item=>item.id===quoteId) ?? {};
  const car = byId.get(id);
  const removeAttrs = 'data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"';
  openSheet(quote.id ? 'Rediger tilbud' : 'Legg til tilbud','<form id="quote-form" class="form-grid" data-id="'+esc(id)+
    '" data-quote="'+esc(quote.id ?? '')+'"><p class="sheet-vehicle full">'+esc(car ? carTitle(car)+' · '+car.trim : id.replaceAll('-',' '))+'</p>'+
    '<label class="full">Forhandler<input name="dealer" value="'+esc(quote.dealer)+
    '" maxlength="100" placeholder="Valgfritt"></label>' +
    '<div class="full">'+numberField('price','Pris fra forhandler (kr)',quote.price,'required min="1" max="25000000" step="1"')+'</div>' +
    '<details class="full form-details"><summary>Gebyrer, vinterhjul og datoer</summary><div class="form-grid">' +
    numberField('fees','Gebyrer ut over prisen (kr)',quote.fees,'min="0" max="25000000" step="1" placeholder="0 hvis inkludert"') +
    select('tires','Vinterhjul',[['unknown','Avklar senere'],['included','Inkludert'],['extra','Koster ekstra']],quote.tires) +
    '<div id="tire-price"'+(quote.tires==='extra' ? '' : ' hidden')+'>' +
    numberField('tiresPrice','Vinterhjul (kr)',quote.tiresPrice,'min="0" max="25000000" step="1"'+(quote.tires==='extra' ? '' : ' disabled')) + '</div>' +
    '<label>Gyldig til<input name="until" type="date" value="'+esc(quote.until)+'"></label>' +
    '<label>Leveringsdato<input name="delivery" type="date" value="'+esc(quote.delivery)+'"></label></div></details>' +
    '<div class="quote-preview full"><span>Tilbudssum</span><strong id="quote-preview-amount"></strong>'+
    '<small id="quote-preview-note"></small></div><button type="submit" class="btn primary full">Lagre tilbud</button>' +
    (quote.id ? labelButton('Fjern tilbud','ask-remove-quote','quiet full',removeAttrs+' aria-controls="confirm-remove-quote"')+
      '<section class="confirm-removal full" id="confirm-remove-quote" hidden aria-labelledby="remove-quote-heading">'+
      '<h3 id="remove-quote-heading">Fjerne tilbudet?</h3><div class="sheet-actions">'+
      labelButton('Behold tilbudet','cancel-remove-quote','btn outline')+labelButton('Fjern tilbud','remove-quote','btn danger',removeAttrs)+'</div></section>' : '') +
    '</form>');
  updateQuotePreview($('quote-form'));
}

function quoteFromForm(form,id) {
  const amount = name=>form.elements[name].valueAsNumber;
  return savedQuote({...Object.fromEntries(new FormData(form)),id,price:amount('price'),fees:amount('fees'),tiresPrice:amount('tiresPrice')});
}

function updateQuotePreview(form) {
  const quote = quoteFromForm(form,'preview');
  const invalid = [...form.querySelectorAll('input[type="number"]:enabled')].some(field=>!field.validity.valid);
  const ready = quote && !invalid;
  $('quote-preview-amount').textContent = ready ? nok(quoteTotal(quote)) : '—';
  $('quote-preview-note').textContent = ready ? quoteAmountNote(quote) : form.elements.price.value ?
    'Kontroller beløpene i skjemaet.' : 'Oppgi kontantprisen for å se summen.';
}
const amount = 'min="0" max="25000000" step="any"';
const percent = 'min="0" max="100" step="any"';
const yearsField = 'required min="1" max="15" step="1"';
const fields = (items,values) => items.map(([key,title,options])=>numberField(key,title,values[key],options)).join('');

function costCar(car) {
  const saved = journey.costs[car.id];
  const quote = quoteFor(car.id,saved?.loanInputs?.['']?.quoteId || saved?.quoteId);
  const availableQuotes = (journey.quotes[car.id] ?? []).filter(item=>activeQuote(item));
  const quoteChoice = quote ?? (availableQuotes.length===1 ? availableQuotes[0] : null);
  const input = ownershipInputs(catalog,car,quote,saved);
  const offers = campaignOffers(catalog,car);
  const electric = car.fuel === 'Elbil';
  const plugIn = car.fuel === 'Ladbar hybrid';
  return '<details class="panel cost-car"><summary>' + esc(carTitle(car)) + '<small>' + esc(car.trim) + '</small></summary>' +
    '<fieldset class="form-grid" aria-label="' + esc(carTitle(car) + ' · ' + car.trim) + '" data-cost-id="' + car.id +
    '" data-quote-id="'+esc(quoteChoice?.id ?? '')+'" data-use-quote="'+input.useQuote+'" data-active-offer="'+esc(input.promotion?.id ?? '')+'">' +
    (offers.length ? select('offerId','Lån',[['','Ordinært lån'],...offers.map(offer=>[offer.id,pct(offer.rate) + ' i ' + offer.months + ' mnd.'])],
      input.promotion?.id) : '') +
    '<p class="muted small full" data-campaign-terms hidden></p>' +
    '<div class="form-grid full" data-campaign-fees' + (input.promotion ? '' : ' hidden') + '>' +
    fields([['campaignSetup','Etableringsgebyr (kr)',amount],['campaignFee','Termingebyr (kr/mnd.)',amount]],input) + '</div>' +
    fields([['price','Kjøpspris levert (kr)','min="1" max="75000000" step="1"']],input) +
    (availableQuotes.length > 1 ? select('quoteId','Forhandlertilbud',[['','Velg et tilbud'],...availableQuotes.map((item,index)=>
      [item.id,(item.dealer || 'Tilbud '+(index+1)) + ' · ' + nok(quoteTotal(item))])],quote?.id) : '') +
    (availableQuotes.length ? labelButton(quoteChoice ? 'Bruk eget tilbud · ' + nok(quoteTotal(quoteChoice)) : 'Bruk valgt tilbud',
      'use-quote','btn outline','data-id="' + car.id + '"') : '') +
    '<p class="muted small full" data-price-info></p>' +
    fields([['resalePercent','Salgsverdi (% av kjøpspris)',percent],
      ['insuranceAnnual','Forsikring (kr/år)',amount],['serviceAnnual','Service og dekk (kr/år)',amount]],input) +
    (plugIn ? fields([['powerShare','Kjøring på strøm (%)',percent]],input) +
      '<p class="muted small full">Bruk eget forbruk for hver kjøremodus.</p>' : '') +
    (electric || plugIn ? fields([['energyUse','Strømforbruk (kWh/100 km)','min="0" max="120" step="any"']],input) : '') +
    (!electric ? fields([['fuelUse','Drivstofforbruk (l/100 km)','min="0" max="50" step="any"']],input) : '') +
    '</fieldset></details>';
}

function savedCostSettings(saved) {
  const settings = {...defaultCostSettings,...journey.costSettings};
  for (const field of costSettingsFields) {
    if (saved && Object.hasOwn(saved,field)) settings[field] = saved[field];
  }
  return settings;
}

function cost(cars, unavailable = 0) {
  if (!cars.length) return detail(null);
  const settings = savedCostSettings(cars.length===1 ? journey.costs[cars[0].id] : null);
  const plug = cars.some(car=>['Elbil','Ladbar hybrid'].includes(car.fuel));
  const fuel = cars.some(car=>car.fuel !== 'Elbil');
  const cashMode = settings.depositCash != null;
  const terms = Array.from({length:15},(_,index)=>[index+1,index+1+' år']);
  return '<section class="section page-head"><h1>Eierkostnad</h1>' + (cars.length > 1 ?
    '<p>' + cars.length + ' varianter med samme eiertid og kjørelengde</p>' : '') + '</section>' +
    '<form id="cost-form" class="cost-form">' +
    '<section class="section cost-first"><div class="cost-summary-heading"><div><h2 id="cost-heading">Anslått eierkostnad</h2>' +
    '<p class="muted small" id="cost-period"></p></div>' + labelButton('Juster tall','cost-adjust','btn outline','aria-controls="cost-editor"','filter') +
    '</div><div id="cost-result" class="cost-result" aria-labelledby="cost-heading" tabindex="-1"></div>' +
    (unavailable ? '<p class="muted small">'+(unavailable===1 ? 'Én variant fra kladden er ute av katalogen.' :
      unavailable+' varianter fra kladden er ute av katalogen.')+'</p>' : '') +
    '<span class="visually-hidden" id="cost-live" role="status"></span>' +
    '<p class="muted small" id="cost-announcement" role="status"></p>' +
    labelButton('Del kjøpsoppsummering','purchase-summary','quiet','','share')+'</section>' +
    '<section class="section cost-quick buyer-panel" aria-labelledby="cost-quick-title">' +
    '<h2 id="cost-quick-title">Lån og kjørelengde</h2>' +
    labelButton('Se beløp','show-cost-result','btn outline','aria-controls="cost-result"') + '<div class="form-grid">' +
    select('termYears','Nedbetalingstid',terms,settings.termYears) +
    numberField('annualKm','Kjørelengde (km/år)',settings.annualKm,'required ' + amount) +
    '<div class="equity-fields full">' + select('depositUnit','Egenkapital i',[['percent','Prosent'],['cash','Kroner']],cashMode ? 'cash' : 'percent') +
    '<div id="equity-percent">' + numberField('depositPercent','Egenkapital (%)',settings.depositPercent,'required ' + percent) + '</div>' +
    '<div id="equity-cash" hidden>' + numberField('depositCash','Egenkapital (kr)',settings.depositCash,amount) + '</div></div></div></section>' +
    '<section class="section"><details id="cost-editor" class="panel form-details"><summary>Innstillinger for beregningen</summary>' +
    '<div class="stack"><div class="form-grid">' +
    fields([['years','Eiertid (år)',yearsField]],settings) +
    '<details class="full form-details" id="cost-common"><summary>Lån, energi og andre utgifter</summary><div class="form-grid">' +
    fields([['tradeIn','Innbytte etter restlån (kr)',amount+' placeholder="Valgfritt"'],['rate','Nominell rente, ordinært lån (%)','required min="0" max="50" step="any"'],
      ['setup','Etableringsgebyr, ordinært lån (kr)','required ' + amount],
      ['monthlyFee','Termingebyr, ordinært lån (kr/mnd.)','required ' + amount],['otherAnnual','Bom og andre utgifter (kr/år)','required ' + amount]],settings) +
    (plug ? fields([['electricityPrice','Hjemmelading (kr/kWh)','required ' + amount],
      ['chargeAwayPercent','Lading borte (%)','required ' + percent],['awayElectricityPrice','Lading borte (kr/kWh)',amount]],settings) : '') +
    (fuel ? fields([['fuelPrice','Drivstoffpris (kr/l)','required ' + amount]],settings) : '') + '</div></details></div>' +
    cars.map(costCar).join('') + '</div></details><button type="submit" class="btn primary wide">Lagre beregning</button></section></form>';
}

function costFormFields(parent,names) {
  return Object.fromEntries([...parent.querySelectorAll('input[name]')].filter(field=>names.includes(field.name))
    .map(field=>[field.name,Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : null]));
}

function updateCostEquity(form) {
  const cash = form.elements.depositUnit.value==='cash';
  $('equity-cash').hidden = !cash;
  $('equity-percent').hidden = cash;
  form.elements.depositCash.disabled = !cash;
  form.elements.depositCash.required = cash;
  form.elements.depositPercent.disabled = cash;
}

const costCarFields = ['price','resalePercent','insuranceAnnual','serviceAnnual','energyUse','fuelUse','powerShare','campaignSetup','campaignFee'];
const draftKey = () => current().draft?.key ?? current().ids?.slice().sort().join(',');
const draftField = field => (field.closest('[data-cost-id]')?.dataset.costId ?? '') + '/' + field.name;
const loanInputsByCar = new WeakMap();

function currentLoanInputs(box) {
  const offer = box.dataset.activeOffer ?? '';
  const values = costFormFields(box,offer ? ['price','campaignSetup','campaignFee'] : ['price']);
  return {...loanInputsByCar.get(box),[offer]:{...values,
    useQuote:box.dataset.useQuote === 'true',quoteId:box.dataset.quoteId}};
}

function costLoanInputs(car, choices, offerId) {
  const saved = {...journey.costs[car.id],loanInputs:choices};
  const selectedQuoteId = (choices?.[''] ?? saved).quoteId;
  const quote = quoteFor(car.id,selectedQuoteId);
  return {quote,input:ownershipInputs(catalog,car,quote,saved,offerId)};
}

function readCostDraft() {
  const form = $('cost-form');
  if (!form || !current().costDrafted) return null;
  const editor = $('cost-editor');
  const fields = [...form.querySelectorAll('input[name],select[name]')];
  const visible = {
    entries:Object.fromEntries(fields.map(field=>[draftField(field),field.value])),
    open:editor.open,
    common:$('cost-common').open,
    cars:[...form.querySelectorAll('[data-cost-id]')].map(box=>({
      id:box.dataset.costId,open:box.closest('details').open,useQuote:box.dataset.useQuote,quoteId:box.dataset.quoteId,
      loanInputs:currentLoanInputs(box)
    }))
  };
  return current().draft?.missing ? keepUnavailableDraftFields(costDrafts.get(draftKey()),visible) : visible;
}

function captureCostDraft() {
  const draft = readCostDraft();
  if (!draft) return;
  const key = draftKey();
  costDrafts.delete(key);
  costDrafts.set(key,draft);
  if (costDrafts.size > 8) costDrafts.delete(costDrafts.keys().next().value);
  persistDrafts();
}

function persistDrafts() {
  const drafts = [...costDrafts];
  const serialized = JSON.stringify(drafts);
  if (globalThis.BilGuideNative?.saveCostDrafts?.(serialized)) return;
  if (globalThis.webkit?.messageHandlers?.bilGuide) native('save-cost-drafts',serialized);
  setStorage(draftStorageKey,drafts);
}

const latestDraft = () => resumableCostDrafts(costDrafts,byId)[0];

function markCostDraftEdited() {
  current().costDrafted = true;
  if (journey.resumeMode !== 'cost') {
    journey.resumeMode = 'cost';
    save();
  }
  $('cost-announcement').textContent = '';
}

function restoreCostDraft() {
  const form = $('cost-form');
  const draft = costDrafts.get(draftKey());
  if (!form || !draft) return;
  if (draft.deferred && !draft.deferred.some(id=>current().ids.includes(id))) return;
  current().costDrafted = true;
  for (const field of form.querySelectorAll('input[name],select[name]')) {
    const value = draft.entries[draftField(field)];
    if (value !== undefined) field.value = value;
  }
  $('cost-editor').open = draft.open;
  $('cost-common').open = draft.common;
  for (const box of form.querySelectorAll('[data-cost-id]')) {
    if (draft.deferred && !draft.deferred.includes(box.dataset.costId)) continue;
    const entry = draft.cars.find(item=>item.id===box.dataset.costId);
    if (!entry) continue;
    box.closest('details').open = entry.open;
    box.dataset.useQuote = entry.useQuote;
    box.dataset.quoteId = entry.quoteId ?? '';
    if (entry.loanInputs) loanInputsByCar.set(box,entry.loanInputs);
    const offer = draft.entries[entry.id+'/offerId'] ?? '';
    const selected = box.querySelector('[name="offerId"]')?.value ?? '';
    box.dataset.activeOffer = offer;
    if (offer!==selected) switchCostLoan(box,selected);
    else if (entry.useQuote==='true') {
      const quote = quoteFor(entry.id,entry.quoteId);
      const {input} = costLoanInputs(byId.get(entry.id),loanInputsByCar.get(box),'');
      box.querySelector('[name="price"]').value = quote ? quoteTotal(quote) : input.base ?? '';
      if (!quote) box.dataset.useQuote = 'false';
    }
  }
}

function openCostEditor(id, field) {
  const editor = $('cost-editor');
  editor.open = true;
  const box = id ? $('cost-form').querySelector('[data-cost-id="' + CSS.escape(id) + '"]') : null;
  if (box) box.closest('details').open = true;
  const target = field && box ? box.querySelector('[name="' + CSS.escape(field) + '"]') :
    box?.querySelector('input:not([disabled]),select') || $('cost-form').elements.years;
  if (!target) return;
  target.focus({preventScroll:true});
  revealFocus(target);
}

function applyCostQuote(box, quote) {
  const loan = box.querySelector('[name="offerId"]');
  if (loan) loan.value = '';
  if (box.dataset.activeOffer) switchCostLoan(box,'');
  const choice = box.querySelector('[name="quoteId"]');
  if (choice) choice.value = quote.id;
  box.querySelector('[data-do="use-quote"]').textContent = 'Bruk eget tilbud · '+nok(quoteTotal(quote));
  box.querySelector('[name="price"]').value = quoteTotal(quote);
  box.dataset.quoteId = quote.id;
  box.dataset.useQuote = 'true';
  markCostDraftEdited();
}

function switchCostLoan(box, offerId) {
  const choices = currentLoanInputs(box);
  loanInputsByCar.set(box,choices);
  const car = byId.get(box.dataset.costId);
  const {quote,input} = costLoanInputs(car,choices,offerId);
  const choice = box.querySelector('[name="quoteId"]');
  const quoteChoice = quote ?? (!choice ? quoteFor(car.id) : null);
  box.dataset.activeOffer = offerId;
  box.dataset.useQuote = String(input.useQuote);
  box.dataset.quoteId = quoteChoice?.id ?? '';
  for (const name of ['price','campaignSetup','campaignFee']) box.querySelector('[name="'+name+'"]').value = input[name] ?? '';
  if (choice && !offerId) choice.value = box.dataset.quoteId;
  const button = box.querySelector('[data-do="use-quote"]');
  if (button && !offerId) button.textContent = quoteChoice ? 'Bruk eget tilbud · '+nok(quoteTotal(quoteChoice)) : 'Bruk valgt tilbud';
}

function updateCostCar(box) {
  const car = current().costCars.find(item=>item.id===box.dataset.costId);
  const quote = box.dataset.quoteId ? quoteFor(car.id,box.dataset.quoteId) : null;
  const select = box.querySelector('select[name="offerId"]');
  const offerId = select?.value;
  const saved = journey.costs[car.id];
  const input = ownershipInputs(catalog,car,quote,saved,offerId ?? '');
  const priceField = box.querySelector('[name="price"]');
  const promotion = campaignOffers(catalog,car).find(offer=>offer.id===offerId);
  const terms = box.querySelector('[data-campaign-terms]');
  terms.hidden = !promotion;
  terms.textContent = promotion ? pct(promotion.rate) + ' nominell rente i ' + promotion.months + ' mnd., deretter ' +
    pct(promotion.afterRate) + '. Minst ' + pct(promotion.minDeposit) + ' egenkapital. Løpetid ' + promotion.loanYears + ' år.' : '';
  box.querySelector('[data-campaign-fees]').hidden = !promotion;
  for (const name of ['campaignSetup','campaignFee']) {
    const field = box.querySelector('[name="' + name + '"]');
    field.disabled = !promotion;
  }
  const info = ownershipPriceInfo(priceField.valueAsNumber,
    {...input,promotion,base:promotion?.financePrice ?? input.market.value},quote,box.dataset.useQuote === 'true');
  box.querySelector('[data-price-info]').textContent = info.label;
  return {car,promotion,info};
}

function info() {
  return '<section class="section page-head"><h1>Om guiden</h1></section><section class="section info-list">' +
    '<div class="panel stack"><h2 class="icon-heading"><span>'+icon('car')+'</span>Bilkatalogen</h2>'+
    '<div class="catalog-info"><strong id="catalog-date">Katalog datert '+esc(dateLabel(catalog.updated))+'.</strong>'+
    '<p class="muted small" id="catalog-status" role="status">'+esc(catalogStatus(catalogSource,catalogCheck))+'</p></div>'+
    (build.origin ? labelButton(refreshRunning ? 'Sjekker katalogen …' : 'Se etter oppdatering','refresh','btn outline',
      'id="catalog-refresh"'+(refreshRunning ? ' disabled' : '')) : '')+
    '<details class="info-disclosure"><summary>Priser og kilder</summary><p>Pris og spesifikasjoner kan endre seg. Bekreft totalpris, levering og utstyr med forhandleren.</p>'+
    (build.origin ? link('Om guiden og kildene',build.origin+'/om/') : '')+'</details></div>'+
    '<div class="panel stack"><h2 class="icon-heading"><span>'+icon('shield')+'</span>Dine opplysninger</h2>'+
    '<p>Søk, lagrede biler, beregninger, tilbud og notater ligger på denne enheten.</p>'+
    labelButton('Åpne sikkerhetskopi','manage-backup','btn outline','','archive')+
    '<details id="privacy-details" class="info-disclosure"><summary>Personvern og lokale data</summary><p>Du velger selv hva du deler og hvilke kalenderavtaler du oppretter. Når du åpner en ekstern kilde, gjelder nettstedets vilkår.</p>'+
    (build.origin ? '<p>Katalogoppdateringer sender en vanlig nettforespørsel uten egne notater eller valg.</p>'+link('Personvern på nett',build.origin+'/personvern/') : '')+
    labelButton('Slett lokale opplysninger','clear','quiet')+'</details></div>'+
    (build.origin ? '<div class="info-help">'+icon('help')+link('Hjelp og kontakt',build.origin+'/kontakt/')+'</div>' : '')+'</section>';
}

function readSearchScroll() {
  return $('search-pane')?.scrollTop ?? window.scrollY;
}

function renderNav() {
  $('nav').innerHTML = '<div class="nav-inner">' + tabs.map(([id,label,symbol]) => {
    const picks = id === 'compare' ? journey.compare.length : 0;
    return '<button type="button" data-do="tab" data-id="' + id + '"' +
      (id === activeTab ? ' aria-current="page"' : '') + (picks ? ' aria-label="Sammenlign, '+picks+' valgt"' : '') +
      '><span class="nav-icon">' + icon(symbol) + (picks ? '<b aria-hidden="true">'+picks+'</b>' : '')+
      '</span><span>' + label + '</span></button>';
  }).join('') + '</div>';
}

function render({ keepScroll = false, focus = true, resumeScroll } = {}) {
  const view = current();
  const car = byId.get(view.id);
  const split = wideSearch.matches && activeTab === 'search' && ['search','detail'].includes(view.type);
  if (resumeScroll!==undefined) searchListScroll = resumeScroll;
  else if ($('results')) searchListScroll = readSearchScroll();
  const parent = stack.at(-2)?.type;
  const backLabel = view.type==='buyer' && view.matched ? 'Bilvelger' : view.type==='search' ? 'Oversikt' : ({
    home:'Oversikt',search:'Finn bil',buyer:stack.at(-2)?.matched ? 'Bilforslag' : 'Bilvelger',saved:'Lagret',compare:'Sammenlign',
    detail:'Bilsiden',drive:'Prøvekjøring',quotes:'Tilbud',cost:'Eierkostnad',archives:'Arkiv'
  }[parent] ?? 'Tilbake');
  const top = stack.length > 1 || view.type==='search'
    ? '<button class="back-link" type="button" data-do="back" aria-label="' +
      (backLabel==='Tilbake' ? 'Tilbake' : 'Tilbake til ' + backLabel) + '">' + icon('back') + '<span>' + backLabel + '</span></button>' +
      '<span class="brand">Bilkjøpsguiden</span>'
    : '<img class="brand-lockup" src="brand.svg" alt="Bilkjøpsguiden" width="327" height="64">';
  $('top').innerHTML = '<div class="top-inner">' + top +
    (view.type === 'info' ? '<span></span>' : glyphButton('Om guiden og personvern', 'info', 'settings')) + '</div>';
  renderNav();
  const pages = {home, search:searchPage, buyer, detail:()=>detail(car), compare:comparison, saved, archives:archivePage,
    drive:()=>drive(view.id,car), quotes:()=>quotePage(view.id,car), cost:()=>cost(view.costCars,view.draft?.missing), info};
  $('screen').innerHTML = split ?
    '<div class="search-split"><div id="search-pane" role="region" aria-label="Finn bil">'+searchPage()+
    '</div><div id="detail-pane" role="region" aria-label="Valgt variant" tabindex="-1">' +
    (view.type==='detail' ? detail(car) : '<div class="pane-prompt"><span class="empty-icon">' + icon('car') + '</span><p>Velg en bil for å se detaljer</p></div>')+'</div></div>' : pages[view.type]();
  $('screen').dataset.view = view.type;
  if ($('buyer-form')) updateBuyerForm($('buyer-form'));
  if ($('results')) showResults();
  if (view.type === 'cost') {
    for (const box of $('screen').querySelectorAll('[data-cost-id]')) {
      loanInputsByCar.set(box,normalizeLoanInputs(journey.costs[box.dataset.costId]?.loanInputs));
    }
    restoreCostDraft();
    updateCostEquity($('cost-form'));
    if (view.startQuote) {
      const box = $('cost-form').querySelector('[data-cost-id]');
      const quote = quoteFor(view.id,view.startQuote);
      if (box && quote) {
        applyCostQuote(box,quote);
        $('cost-editor').open = false;
        captureCostDraft();
      }
      delete view.startQuote;
    }
    showCost();
  }
  if ($('garage-result') && (journey.garage.length || journey.garage.width)) showGarage();
  if (split) {
    $('search-pane').scrollTop = searchListScroll;
    $('detail-pane').scrollTop = view.detailScroll ?? 0;
  }
  const pageScroll = view.type==='search' ? searchListScroll : view.scroll ?? 0;
  if (!keepScroll) window.scrollTo(0,split ? 0 : pageScroll);
  if (focus) $('screen').focus({preventScroll:true});
}

function focusKey(target) {
  if (!target?.dataset.do) return null;
  const {do:action,id} = target.dataset;
  const selector = 'button[data-do="' + CSS.escape(action) + '"]' +
    (id == null ? ':not([data-id])' : '[data-id="' + CSS.escape(id) + '"]');
  return {selector,index:[...document.querySelectorAll(selector)].indexOf(target)};
}

function restoreFocus(key) {
  if (!key) return false;
  const target = document.querySelectorAll(key.selector)[key.index];
  if (!target) return false;
  target.focus({preventScroll:true});
  revealFocus(target);
  return true;
}

function reflowSearchLayout() {
  const view = current();
  if (!initialized || activeTab!=='search' || !['search','detail'].includes(view.type) || $('sheet').open ||
      wideSearch.matches===Boolean($('search-pane'))) return;
  if (view.type==='detail') {
    if (wideSearch.matches) view.detailScroll = window.scrollY;
    else view.scroll = $('detail-pane').scrollTop;
  }
  const active = document.activeElement;
  const query = $('query');
  const selection = query && query===active ? [query.selectionStart,query.selectionEnd,query.selectionDirection] : null;
  const focus = focusKey(active);
  render({focus:false});
  const field = selection && $('query');
  if (field) {
    field.focus({preventScroll:true});
    field.setSelectionRange(...selection);
    revealFocus(field);
  } else restoreFocus(focus);
}

function revealFocus(target) {
  const modal = $('sheet').open;
  if (modal ? !$('sheet').contains(target) : !$('screen').contains(target) || target === $('screen')) return;
  const pane = modal ? target.closest('.filter-body') ?? $('sheet') : target.closest('#search-pane,#detail-pane');
  const paneBounds = pane?.getBoundingClientRect();
  const viewport = window.visualViewport;
  const toolbar = !modal && target.closest('#results,#filter-pills') && $('filter-toggle')?.parentElement;
  const toolbarBounds = toolbar ? toolbar.getBoundingClientRect() : null;
  const edge = Math.max(modal ? 0 : $('top').getBoundingClientRect().bottom,paneBounds?.top ?? 0,viewport?.offsetTop ?? 0);
  const top = Math.max(edge,toolbarBounds && toolbarBounds.top<=edge+1 ? toolbarBounds.bottom : edge)+5;
  const buyerFooter = target.closest('#buyer-form') && !target.closest('.buyer-footer') ? document.querySelector('.buyer-footer') : null;
  const nav = $('nav').getBoundingClientRect();
  const bottom = Math.min(modal || nav.right<=$('screen').getBoundingClientRect().left ? innerHeight : nav.top,buyerFooter?.getBoundingClientRect().top ?? innerHeight,paneBounds?.bottom ?? innerHeight,
    viewport ? viewport.offsetTop+viewport.height : innerHeight)-5;
  const delta = focusScrollDelta(target.getBoundingClientRect(),top,bottom);
  if (delta) (pane ?? window).scrollBy(0,delta);
}

function trackBarHeight(id, property) {
  const element = $(id);
  const update = ()=>{
    const height = Math.ceil(element.getBoundingClientRect().height);
    if (height>0) document.documentElement.style.setProperty(property,height+'px');
  };
  new ResizeObserver(update).observe(element);
}

function park() {
  if (noteTimer) saveDrive();
  clearTimeout(costStatusTimer);
  flushSearchProgress(false);
  if (current().type === 'cost') captureCostDraft();
  if (!undoAction) clearToast();
  suggesting = false;
  sheetReturn = null;
  if ($('sheet').open) $('sheet').close();
  current().scroll = window.scrollY;
  if ($('results')) searchListScroll = readSearchScroll();
  if ($('detail-pane')) current().detailScroll = $('detail-pane').scrollTop;
}

function selectTab(tab,{fresh = false,root = false, search, top = false } = {}) {
  if (!tabStacks.has(tab)) return;
  park();
  if (tab==='search') {
    if (resumeSearchOnOpen && !search) search = journey.searchProgress ?? undefined;
    resumeSearchOnOpen = false;
  }
  activeTab = tab;
  if (fresh) tabStacks.set(tab,[{type:tab}]);
  stack = tabStacks.get(tab);
  if (root) stack.splice(1);
  if (top) current().scroll = 0;
  if (search) {
    if (filterDraft) {
      const currentFilters = normalizeSearchProgress({filters})?.filters;
      if (!currentFilters || search!==journey.searchProgress || searchQuery(currentFilters)!==searchQuery(search.filters)) {
        filterDraft = null;
      }
    }
    filters = {...firstFilters,...search.filters};
    count = search.count ?? pageSize;
    trackingSearch = Boolean(normalizeSearchProgress({filters}));
  }
  if (tab==='compare' && !stack[0].sharedIds && journey.compare.length && journey.resumeMode!=='compare') {
    journey.resumeMode = 'compare';
    save();
  }
  render({resumeScroll:search ? search.scroll ?? 0 : top ? 0 : undefined});
  if (tab==='search') flushSearchProgress();
}

function go(type, id, trigger = document.activeElement, draft) {
  const returnFocus = focusKey(trigger);
  park();
  const next = {type,id,returnFocus};
  if (type === 'cost') {
    next.ids = draft?.ids ?? (Array.isArray(id) ? id : id ? [id] : carsFor(compareIds()).map(car=>car.id));
    next.costCars = carsFor(next.ids);
    next.draft = draft;
    if (trigger?.dataset.do==='cost-from-quote') next.startQuote = trigger.dataset.quote;
  }
  if (type === 'detail' && byId.has(id)) {
    if (trigger?.closest?.('#result-cards .compact-list')) next.fromSearchResults = true;
    if (trigger?.closest?.('#matches')) next.variantNeeds = current().buyerDraft ?? journey.criteria;
    recordRecent(id);
  }
  if (type==='detail' && current().type==='detail' && trigger?.closest('#search-pane')) stack[stack.length-1] = next;
  else stack.push(next);
  render();
  if (type==='detail') $('detail-pane')?.focus({preventScroll:true});
}
function back() {
  if ($('sheet').open) { $('sheet').close(); return true; }
  if (current().type==='buyer' && current().matched) {
    current().matched = false;
    current().scroll = 0;
    render();
    return true;
  }
  if (stack.length <= 1) {
    if (current().type === 'home') return false;
    const returnFocus = current().returnHomeFocus;
    selectTab('home',{root:true});
    restoreFocus(returnFocus);
    return true;
  }
  park();
  const previous = stack.pop();
  render({focus:false});
  if (!restoreFocus(previous.returnFocus)) $('screen').focus({preventScroll:true});
  return true;
}
function filterSheet(showApplied = false, openService = false) {
  const values = filterDraft ? {...filters,...filterDraft.values} : filters;
  const optionList = values => [['','Alle'],...unique(values).map(value=>[value,value])];
  const checkbox = (name, label) => '<label class="check"><input name="' + name + '" type="checkbox" value="1"' +
    (values[name] ? ' checked' : '') + '> ' + label + '</label>';
  const group = (key,title,fields)=>{
    const selected = fields.some(field=>values[field]);
    const open = filterDraft?.[key] ?? selected;
    return '<details class="filter-section" id="filter-'+key+'"'+(open ? ' open' : '')+'><summary>'+title+
      '<small data-filter-fields="'+fields.join(' ')+'"></small></summary><div class="form-grid">';
  };
  openSheet('Filtre','<form id="filter-form" class="filter-form">' +
    '<div class="filter-body">'+(showApplied ? '<div class="pills sheet-filter-pills" id="sheet-filter-pills" aria-label="Aktive filtre"></div>' : '')+
    '<section class="filter-group"><h3>Pris (kr)</h3><div class="form-grid">' +
    numberField('priceMin','Fra',values.priceMin,'min="1" max="25000000" step="1" placeholder="Ingen nedre grense"') +
    numberField('price','Til',values.price,'min="1" max="25000000" step="1" placeholder="Ingen øvre grense"') +
    '</div><div class="budget-presets" role="group" aria-label="Sett makspris">' +
    budgetPresets.map(value=>labelButton(nok(value),'filter-budget','pill','data-id="' + value + '" aria-pressed="' + (Number(values.price)===value) + '"')).join('') +
    '</div><p class="muted small" id="filter-error" role="status" hidden></p>'+
    '<div class="price-criteria">'+checkbox('verified','Kun sjekkede priser')+
    '<div id="estimate-choice"'+(values.price || values.priceMin ? '' : ' hidden')+'>'+
    checkbox('estimate','Ta med prisanslag i prisintervallet')+'</div></div></section>' +
    group('vehicle','Bil og drivlinje',['brand','fuel','body','drive']) +
    select('brand','Bilmerke',optionList(catalog.cars.map(car=>car.brand)),values.brand) +
    select('fuel','Drivstoff',optionList(catalog.cars.map(car=>car.fuel)),values.fuel) +
    select('body','Biltype',optionList(catalog.cars.map(car=>car.body)),values.body) +
    select('drive','Drivhjul',optionList(catalog.cars.map(car=>car.drive)),values.drive) + '</div></details>' +
    group('capacity','Rekkevidde og plass',['range','winterRange','seats','boot','tow']) +
    numberField('range','Min. rekkevidde (km WLTP)',values.range,'min="1" max="1500"') +
    numberField('winterRange','Min. målt vinterrekkevidde (km)',values.winterRange,'min="1" max="1500" aria-describedby="filter-winter-note"') +
    '<p class="muted small full" id="filter-winter-note">Viser varianter med egen måling fra en vintertest.</p>' +
    numberField('seats','Min. antall seter',values.seats,'min="1" max="12"') +
    numberField('boot','Min. bagasjerom (l)',values.boot,'min="1" max="5000"') +
    numberField('tow','Min. tilhengervekt (kg)',values.tow,'min="1" max="5000"') + '</div></details>' +
    '<details class="service-filter" id="filter-service"'+((openService || (filterDraft?.serviceOpen ?? hasServiceFilters(values)))?' open':'')+'>'+
    '<summary><span>'+icon('calendar')+' Serviceintervall</span><small data-service-count'+(hasServiceFilters(values)?'':' hidden')+'>'+
    (hasServiceFilters(values)?serviceFilterCount(values)+' valgt':'')+'</small></summary>'+
    serviceFilterFields(values)+'</details>'+
    '<details class="form-details filter-section" id="filter-extra"'+(filterDraft?.advanced ? ' open' : '')+'><summary>Salgsstatus, tilbud og visning</summary><div class="form-grid">' +
    select('availability','Salgsstatus',[['','Alle'],['I salg','I salg · bestilling og lager'],['Oppført for salg','Oppført for salg'],
      ['Lagerbil','Lagerbil'],['Kommende','Kommende'],['Avklar med forhandler','Avklar med forhandler']],values.availability) +
    select('show','Vis',[['','Automatisk'],...Object.entries(showLabels)],values.show) +
    checkbox('offer','Kun med kampanje') + checkbox('rate','Kun med kampanjerente') +
    checkbox('china','Kinesiske elbilmerker') + '</div></details></div>' +
    '<footer class="filter-footer">' + labelButton('Nullstill','reset-filters','btn outline') +
    '<button type="submit" class="btn primary" id="apply-filters" aria-live="polite">Vis treff</button></footer></form>','filter-sheet');
  updateFilterPreview();
  $('filter-form').querySelector('.filter-body').scrollTop = filterDraft?.scroll ?? 0;
  if (openService) $('filter-service').querySelector('summary').focus();
}

function rememberFilterDraft(form) {
  if (!form) return;
  filterDraft = {
    values:Object.fromEntries([...form.elements].filter(field=>field.name).map(field=>
      [field.name,field.type==='checkbox' ? field.checked ? field.value : '' : field.value])),
    vehicle:$('filter-vehicle')?.open,capacity:$('filter-capacity')?.open,
    advanced:$('filter-extra').open,
    serviceOpen:$('filter-service')?.open,
    scroll:form.querySelector('.filter-body').scrollTop
  };
}

function filterValues(form) {
  const values = Object.fromEntries(new FormData(form));
  return {...catalogFilters({...values,sort:filters.sort,highlight:filters.highlight}),q:filters.q,availability:values.availability ?? firstFilters.availability};
}

function updateFilterPreview(changed) {
  const form = $('filter-form');
  const {estimate,verified,price,priceMin} = form.elements;
  estimate.disabled = !price.value && !priceMin.value;
  if ($('estimate-choice')) $('estimate-choice').hidden = estimate.disabled;
  if (changed === estimate && estimate.checked) verified.checked = false;
  if (changed === verified && verified.checked) estimate.checked = false;
  for (const button of form.querySelectorAll('[data-do="filter-budget"]')) {
    button.setAttribute('aria-pressed',String(Number(price.value)===Number(button.dataset.id)));
  }
  const invalidRange = invalidPriceRange({price:price.value,priceMin:priceMin.value});
  const error = $('filter-error');
  error.hidden = !invalidRange;
  error.textContent = invalidRange ? 'Til-prisen må være lik eller høyere enn fra-prisen.' : '';
  const apply = $('apply-filters');
  const values = filterValues(form);
  for (const badge of form.querySelectorAll('[data-filter-fields]')) {
    const count = badge.dataset.filterFields.split(' ').filter(key=>values[key]).length;
    badge.textContent = count ? count+' valgt' : '';
  }
  syncServiceFilters(form,values);
  apply.disabled = invalidRange || [...form.elements].some(field=>field.willValidate && !field.validity.valid);
  if (apply.disabled) {
    apply.textContent = 'Sjekk pris og krav';
    return;
  }
  const {cars,byModel} = mobileResults(catalog,values);
  if ($('sheet-filter-pills')) $('sheet-filter-pills').innerHTML =
    activeFilterChips(values).map(chip=>filterChip(chip,'remove-sheet-filter')).join('');
  apply.textContent = 'Vis ' + resultLabel(cars.length,byModel);
}

function resetFilters() {
  const form = $('filter-form');
  for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'checkbox') field.checked = false;
    else field.value = firstFilters[field.name] ?? '';
  }
  for (const group of form.querySelectorAll('.filter-section')) group.open = false;
  $('filter-extra').open = false;
  if ($('filter-service')) $('filter-service').open = false;
  form.querySelector('.filter-body').scrollTop = 0;
  filterDraft = null;
  updateFilterPreview();
}

function sortSheet() {
  const groups = [
    ['Rekkefølge',['featured','name','price','price-desc']],
    ['Bilens egenskaper',['range','charge','boot','tow']],
    ['Vedlikehold',['serviceMonths','serviceKm']]
  ];
  openSheet('Sorter treff','<div class="sort-options">' + groups.map(([label,keys])=>
    '<section><h3>'+label+'</h3>'+keys.map(key=>labelButton(catalogSorts[key],'apply-sort','sort-choice',
      'data-id="'+key+'" aria-pressed="'+(filters.sort===key)+'"',filters.sort===key ? 'check' : '')).join('')+'</section>').join('')+
    '</div>' + ((filters.price || filters.priceMin) && filters.estimate ?
      '<p class="muted small">Sjekkede priser vises først når du også tar med prisanslag.</p>' : ''));
}

function variantSheet(car) {
  const basePrice = priceFor(car);
  const view = current();
  const showService = view.fromSearchResults && resultHighlight(filters)==='service';
  const choices = modelVariants(catalog,car).sort((a,b)=>Number(b.id===car.id)-Number(a.id===car.id) ||
    (priceFor(a).value ?? Infinity)-(priceFor(b).value ?? Infinity));
  const option = variant=>{
      const active = variant.id===car.id;
      const price = priceFor(variant);
      const delta = price.value==null || basePrice.value==null ? null : price.value-basePrice.value;
      const difference = delta===null ? 'Prisforskjell ukjent' : delta===0 ? 'Samme pris' :
        nok(Math.abs(delta))+(delta>0 ? ' mer' : ' mindre');
      const changes = [
        ['range','Rekkevidde','km WLTP'], ['drive','Drivhjul'], ['boot','Bagasjerom','l']
      ].filter(([key])=>variant[key]!==car[key]).slice(0,2).map(([key,label,unit])=>label+' '+(
        variant[key]==null ? 'ukjent' : unit ? measure(variant[key],unit) : variant[key]));
      const facts = active ? [variant.range != null && measure(variant.range,'km WLTP'),variant.drive].filter(Boolean) : changes;
      return '<button type="button" data-do="choose-variant" data-id="' + esc(variant.id) + '"' +
        (active ? ' aria-current="true"' : '') + '><span><strong>' + esc(variant.trim) + '</strong>'+
        (facts.length ? '<small>'+esc(facts.join(' · '))+'</small>' : '')+
        (showService ? '<small class="variant-service">Service '+esc(serviceComparisonLabel(variant))+'</small>' : '')+
        '</span><span><strong>' + esc(priceText(variant)) + '</strong><small>' +
        esc(active ? 'Valgt variant · '+priceStatus(price) :
          (delta!==null && (!price.verified || !basePrice.verified) ? 'Anslag · ' : '')+difference) +
        '</small></span>' + icon(active ? 'check' : 'chevron') + '</button>';
  };
  const groups = [];
  if (view.fromSearchResults) {
    const matches = new Set(mobileResults({...catalog,cars:choices},{...filters,show:'variants'}).cars.map(item=>item.id));
    groups.push(['Treff i søket',choices.filter(item=>matches.has(item.id))],
      ['Utenfor søket',choices.filter(item=>!matches.has(item.id))]);
  } else if (view.variantNeeds) {
    const {confirmed,uncertain} = matchingBuyerVariants({...catalog,cars:choices},view.variantNeeds);
    const possible = new Set([...confirmed,...uncertain].map(item=>item.car.id));
    groups.push(['Passer valgene dine',confirmed.map(item=>item.car)],['Må avklares',uncertain.map(item=>item.car)],
      ['Utenfor valgene dine',choices.filter(item=>!possible.has(item.id))]);
  } else groups.push(['',choices]);
  openSheet('Velg variant','<p class="muted">'+esc(carTitle(car))+'</p>' + groups.filter(([,items])=>items.length).map(([label,items])=>
    (label ? '<h3 class="variant-group-title">'+label+' <span>('+items.length+')</span></h3>' : '') +
    '<div class="variant-list">'+items.map(option).join('')+'</div>').join(''));
}
function openSheet(title, body, style = '') {
  const sheet = $('sheet');
  if (!sheet.open) sheetReturn = focusKey(document.activeElement);
  sheet.className = style;
  sheet.innerHTML = '<div class="sheet-head"><h2 id="sheet-title">' + esc(title) + '</h2>' + glyphButton('Lukk','close','close') + '</div>' +
    '<p class="sheet-status small" id="sheet-status" role="status"></p>' + body;
  const submit = sheet.querySelector(':is(#report-form,#reminder-form) button[type="submit"]');
  if (submit) submit.before($('sheet-status'));
  if (!sheet.open) sheet.showModal();
}
function showCost(persist = false, announce = false) {
  cancelAnimationFrame(costFrame);
  clearTimeout(costStatusTimer);
  const form = $('cost-form');
  if (!form) return;
  const {settings,sharedInvalid,items} = readCostForm(form);
  if (persist) {
    const costs = {...journey.costs};
    for (const {car,values,promotion,useQuote,quoteId,loanInputs} of items) {
      delete costs[car.id];
      costs[car.id] = {...settings,...values,offerId:promotion?.id ?? '',useQuote,quoteId,loanInputs:normalizeLoanInputs(loanInputs)};
    }
    const next = {...journey,costs,costSettings:settings,resumeMode:'cost'};
    if (!save(next)) return false;
    journey = next;
    $('cost-announcement').textContent = 'Beregningen er lagret. Du finner den under Lagret → Beregninger.';
  }
  renderCost({settings,sharedInvalid,items});
  const status = $('cost-live');
  const message = costAnnouncement({sharedInvalid,items});
  if (!announce) status.dataset.message = message;
  else if (status.dataset.message!==message) {
    costStatusTimer = setTimeout(()=>{
      if (!status.isConnected) return;
      status.dataset.message = message;
      status.textContent = message;
    },650);
  }
  return true;
}

function readCostForm(form) {
  const settings = {...defaultCostSettings,...costFormFields(form,costSettingsFields)};
  settings.termYears = Number(form.elements.termYears.value);
  if (form.elements.depositCash.disabled) settings.depositCash = null;
  else settings.depositPercent = defaultCostSettings.depositPercent;
  const sharedInvalid = !settings.termYears || [...form.querySelectorAll('input[name]')].some(field=>
    costSettingsFields.includes(field.name) && field.willValidate && !field.validity.valid);
  const items = [...form.querySelectorAll('[data-cost-id]')].map(box=>{
    const {car,promotion,info} = updateCostCar(box);
    const values = costFormFields(box,costCarFields);
    values.powerShare ??= car.fuel === 'Elbil' ? 100 : 0;
    const invalid = [...box.querySelectorAll('input')].find(field=>field.willValidate && !field.validity.valid)?.name;
    const missing = invalid || (values.price==null ? 'price' :
      settings.annualKm>0 && values.powerShare>0 && values.energyUse==null ? 'energyUse' :
      settings.annualKm>0 && values.powerShare<100 && values.fuelUse==null ? 'fuelUse' : '');
    const loanOffer = promotion ? {...promotion,setup:values.campaignSetup,monthlyFee:values.campaignFee} : null;
    const estimate = sharedInvalid || invalid ? null : ownershipCost(settings,{...values,promotion:loanOffer});
    const useQuote = box.dataset.useQuote === 'true';
    const quote = useQuote ? quoteFor(car.id,box.dataset.quoteId) : null;
    const unknown = quote ? unknownQuoteCosts(quote) : [];
    const quoteWarning = unknown.length ? 'Avklar '+unknown.join(' og ')+' i tilbudet.' : '';
    return {car,estimate,info,promotion,missing,values,loanOffer,quote,quoteWarning,quoteId:box.dataset.quoteId,useQuote,
      loanInputs:currentLoanInputs(box)};
  });
  return {settings,sharedInvalid,items};
}

function renderCost({settings,sharedInvalid,items}) {
  const comparable = items.length > 1 && items.every(({estimate,info,quoteWarning})=>
    estimate && !estimate.missingFees && !quoteWarning && info.confirmed);
  const lowest = comparable ? Math.min(...items.map(({estimate})=>estimate.monthly)) : null;
  const row = (label,value) => '<div><dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>';
  const missingLabels = {price:'Legg inn kjøpspris',energyUse:'Fyll inn strømforbruk',fuelUse:'Fyll inn drivstofforbruk'};
  const expanded = new Set([...$('cost-result').querySelectorAll('details[open]')].map(item=>item.dataset.summaryCar));
  $('cost-period').textContent = (settings.years ?? '–') + ' år · ' + measure(settings.annualKm,'km per år');
  $('cost-result').innerHTML = '<div class="cost-grid">' + items.map(({car,estimate,info,promotion,missing,values,loanOffer,quote,quoteWarning,loanInputs})=>
    '<article class="panel cost-card"><div class="cost-card-head"><div><h3>' + esc(carTitle(car)) +
    '</h3><p class="muted small">' + esc(car.trim) + '</p></div>' +
    '</div>' + (estimate ?
      '<dl class="cost-key-numbers cost-primary-numbers">'+Object.entries(ownershipAmountLabels).map(([key,label])=>
      '<div'+(key==='monthly'?' class="cost-main-amount"':'')+'><dt>'+label+'</dt><dd>'+esc(nok(estimate[key]))+'</dd></div>').join('')+'</dl>'+
      '<p class="muted small">' + esc(quote?.dealer ? 'Tilbud fra '+quote.dealer : info.label) + '</p>' +
      (Number.isInteger(promotion?.loanYears) ? '<p class="muted small">Kampanjelån med fast løpetid på ' +
        promotion.loanYears + ' år.</p>' : '') +
      (lowest != null && estimate.monthly - lowest >= 1 ?
        '<p class="muted small">Ca. ' + esc(nok(estimate.monthly - lowest)) + ' mer per måned i dette regnestykket.</p>' : '') +
      (estimate.missingFees ? '<p class="cost-warning">Anslag uten alle kampanjegebyrer.</p>' : '') +
      '<details class="form-details" data-summary-car="' + car.id + '"' + (expanded.has(car.id) ? ' open' : '') +
      '><summary>Se regnestykket</summary>' +
      (estimate.tradeIn ? '<dl class="cost-key-numbers">'+row('Innbytte brukt',nok(estimate.tradeIn)) + row('Lån ved kjøp',nok(estimate.financed))+'</dl>' : '') +
      costScenarios(settings,{...values,promotion:loanOffer})+
      '<dl class="cost-breakdown">' + row('Totalt over eiertiden',nok(estimate.total)) +
      (estimate.monthlyPaymentsLater == null ? '' : row('Ut av konto etter kampanjeperioden',nok(estimate.monthlyPaymentsLater))) +
      row('Anslått restgjeld ved salg',nok(estimate.remainingDebt)) + row('Anslått salgsverdi',nok(estimate.resale)) + '</dl></details>' :
      (promotion && values.price && ownershipDeposit(settings,values.price).deposit >= values.price ?
        '<p class="cost-warning">Velg ordinært lån for å regne på kontantkjøp.</p>' :
        promotion && values.price && ownershipDeposit(settings,values.price).deposit < values.price*promotion.minDeposit/100 ?
        '<p class="cost-warning">Kampanjen krever minst ' + esc(pct(promotion.minDeposit)) + ' egenkapital.</p>' :
        '<p class="muted small">' + (sharedInvalid ? 'Kontroller de felles tallene.' : 'Beregningen trenger flere tall.') + '</p>') +
      labelButton(sharedInvalid ? 'Juster felles tall' : missingLabels[missing] || 'Juster tall for bilen','cost-adjust','btn outline',
        sharedInvalid ? '' : 'data-id="' + car.id + '" data-field="' + esc(missing) + '"')) +
      (quoteWarning ? '<p class="cost-warning">'+esc(quoteWarning)+'</p>' : '') +
      (quote ? '<dl class="cost-breakdown quote-breakdown" aria-label="Prisgrunnlag for tilbud">' +
        row('Bilpris i tilbudet',nok(quote.price)) +
        row('Gebyrer i tillegg',quote.fees==null ? 'Uavklart' : nok(quote.fees)) +
        row('Vinterhjul',quote.tires==='included' ? 'Inkludert' : quote.tiresPrice==null ? 'Uavklart' : nok(quote.tiresPrice)) +
        row(quoteWarning ? 'Kjente beløp fra tilbudet' : 'Kjøpspris fra tilbudet',nok(quoteTotal(quote))) + '</dl>' : '') +
      (sharedInvalid ? '' : costLoanComparison(settings,{car,loanOffer,loanInputs},expanded)) + '</article>').join('') + '</div>' +
    '<p class="muted small cost-example">Startverdiene er regneeksempler.' +
    (items.length > 1 && !comparable ? ' Pris, forbruk eller gebyrer må avklares før differansen vises.' : '') + '</p>';
}

function costLoanComparison(settings,{car,loanOffer,loanInputs},expanded) {
  const offers = campaignOffers(catalog,car);
  const offer = loanOffer ?? offers[0];
  if (!offer) return '';
  const {input:ordinary,quote} = costLoanInputs(car,loanInputs,'');
  const {input:promotional} = costLoanInputs(car,loanInputs,offer.id);
  const campaignPrice = offer.financePrice==null && promotional.price===promotional.base ? null : promotional.price;
  const terms = {...offer,setup:promotional.campaignSetup,monthlyFee:promotional.campaignFee};
  const {standard,campaign} = ownershipLoanOptions(settings,ordinary.price,terms,campaignPrice);
  const ordinaryAdditions = ordinary.useQuote ? unknownQuoteCosts(quote) : [];
  const standardConfirmed = ownershipPriceInfo(ordinary.price,ordinary,quote,ordinary.useQuote).confirmed;
  const campaignConfirmed = campaignPrice!=null && ownershipPriceInfo(campaignPrice,promotional,null,false).confirmed;
  const cashPurchase = standard.quote?.phases?.length===0;
  const standardName = cashPurchase ? 'Kontantkjøp' : 'Ordinært lån';
  const campaignName = 'Kampanjelån';
  const active = loanOffer ? 1 : 0;
  const sectionId = 'loan-options-' + car.id;
  const yearLabel = settings.years+' år';
  const money = value => value==null ? '<span aria-hidden="true">–</span><span class="visually-hidden">Mangler beløp</span>' : esc(nok(value));
  const note = value => '<small>' + esc(value) + '</small>';
  const payment = (result,promotion = false) => {
    const [first,later] = result.quote?.phases ?? [];
    if (result.issue) return money(null);
    if (!first) return 'Ingen terminbeløp';
    return money(first.amount) + (promotion && later ? note('Første '+first.months+' mnd.') +
      '<span class="loan-next-payment">'+money(later.amount)+'</span>' + note('Fra måned '+(first.months+1)) : '');
  };
  const table = (key,label,rows,showActive = false) => {
    const id = sectionId+'-'+key;
    const titles = [standardName,campaignName].map((name,index)=>
      '<th scope="col" id="'+id+'-option-'+index+'">'+name+
      (showActive && index===active ? note('Brukes i beregningen') : '')+'</th>').join('');
    const groups = rows.map(([label,left,right,primary],index)=>{
      const heading = id+'-row-'+index;
      return '<tbody'+(primary ? ' class="loan-main-metric"' : '')+'><tr><th id="'+heading+'" scope="rowgroup" colspan="2">'+label+
        '</th></tr><tr>'+[left,right].map((value,index)=>'<td headers="'+id+'-option-'+index+' '+heading+'">'+
        value+'</td>').join('')+'</tr></tbody>';
    }).join('');
    return '<table class="loan-table"><caption class="visually-hidden">'+label+'</caption><thead><tr>'+
      titles+'</tr></thead>'+groups+'</table>';
  };
  const sum = [standard.period?.settlementTotal,campaign.period?.settlementTotal];
  const missingCosts = ordinaryAdditions.length || standard.quote?.missingFees || campaign.quote?.missingFees;
  const provisional = !standardConfirmed || !campaignConfirmed;
  const difference = Math.round(sum[0])-Math.round(sum[1]);
  const insight = sum.every(Number.isFinite) && !missingCosts ?
    '<p class="loan-insight'+(provisional ? ' loan-insight-estimate' : '')+'"><strong>'+
      esc(difference ? nok(Math.abs(difference))+' lavere med '+(difference>0 ? 'kampanjelån' : standardName.toLowerCase()) :
        'Samme sum for begge valg')+'</strong>'+note(provisional ? 'Med oppgitte priser og vilkår' : 'Ved innfrielse etter '+yearLabel)+'</p>' : '';
  const issueText = result => ({
    price:'Kjøpsprisen mangler.',term:'Løpetiden må bekreftes.',
    equity:'Krever minst '+nok(Math.ceil(result.minimum ?? 0))+' i egenkapital.',
    cash:'Kampanjen krever at en del av kjøpsprisen lånefinansieres.',
    terms:'Sjekk renten og lånevilkårene.'
  })[result.issue];
  const conditions = [
    [standardName,issueText(standard),ordinaryAdditions.length ? 'Avklar '+ordinaryAdditions.join(' og ')+' i forhandlertilbudet.' : '',
      standard.price!=null && !standardConfirmed ? 'Sjekk kjøpsprisen.' : '',
      standard.quote?.missingFees ? 'Lånegebyrer mangler. Beløpene er foreløpige.' : ''],
    [campaignName,issueText(campaign),campaign.price!=null && !campaignConfirmed ? 'Sjekk kjøpsprisen.' : '',
      campaign.quote?.missingFees ? 'Lånegebyrer mangler. Beløpene er foreløpige.' : '']
  ].filter(([, ...messages])=>messages.some(Boolean)).map(([name,...messages])=>
    '<li><strong>'+name+'</strong> '+esc(messages.filter(Boolean).join(' '))+'</li>').join('');
  const details = (key,label,body) => {
    const detailId = sectionId+'-'+key;
    return '<details class="form-details loan-details" data-summary-car="'+detailId+'"'+(expanded.has(detailId) ? ' open' : '')+
      '><summary>'+label+'</summary>'+body+'</details>';
  };
  const term = (result,fixed=false) => result.years ? result.years+' år'+(fixed ? note('Fast i kampanjen') : '') : money(null);
  const rate = result => result.quote?.phases?.map(phase=>esc(pct(phase.rate))+
    (result.quote.phases.length>1 ? note(phase.months+' mnd.') : '')).join('') || money(null);
  const fee = (result,amount) => result.issue || !result.quote.phases.length ? money(null) : money(amount);
  const currentChoice = loanOffer ? standard : campaign;
  const otherChoice = loanOffer ? '' : offer.id;
  return '<section class="loan-comparison" aria-labelledby="'+sectionId+'">'+
    '<div class="loan-heading"><div><h4 id="'+sectionId+'" tabindex="-1">Sammenlign lån</h4><p class="muted small">Etter '+yearLabel+' med bilen</p></div>'+
    labelButton('Endre eiertid','cost-adjust','quiet')+'</div>'+
    insight+
    table('summary','Lån etter '+yearLabel,[
      ['Sum ved innfrielse',money(sum[0]),money(sum[1]),true],
      ['Betalt i perioden',money(standard.period?.paid),money(campaign.period?.paid)],
      ['Restgjeld',money(standard.period?.remainingDebt),money(campaign.period?.remainingDebt)],
      ['Terminbeløp per måned',payment(standard),payment(campaign,true)]
    ],true)+
    '<p class="muted small">Sum ved innfrielse er betalt beløp pluss restgjeld. Betalt beløp inkluderer egenkapital, innbytte og lånebetalinger.</p>'+
    (conditions ? '<ul class="loan-conditions" aria-label="Forbehold">'+conditions+'</ul>' : '')+
    (['equity','cash'].includes(campaign.issue) ? labelButton('Endre egenkapital','cost-edit-equity','btn outline') : '')+
    (!currentChoice.issue ? labelButton('Bruk '+(loanOffer ? standardName.toLowerCase() : 'kampanjelån')+' i beregningen',
      'cost-select-loan','btn outline','data-id="'+esc(car.id)+'" data-offer="'+esc(otherChoice)+'"') : '')+
    (offers.length>1 ? labelButton('Velg kampanje','cost-adjust','quiet','data-id="'+esc(car.id)+'" data-field="offerId"') : '')+
    details('terms','Kjøpspris og lånevilkår',table('terms-table','Kjøpspris og lånevilkår',[
      ['Kjøpspris',money(standard.price),money(campaign.price)],
      ['Egenkapital inkl. innbytte',money(standard.deposit),money(campaign.deposit)],
      ['Nedbetalingstid',cashPurchase ? money(null) : term(standard),term(campaign,true)],
      ['Nominell rente',rate(standard),rate(campaign)],
      ['Etableringsgebyr',fee(standard,settings.setup),fee(campaign,terms.setup)+
        (!campaign.issue && terms.setupFinanced && terms.setup>0 ? note('Inngår i lånet') : '')],
      ['Termingebyr per måned',fee(standard,settings.monthlyFee),fee(campaign,terms.monthlyFee)]
    ])+link('Se kampanjevilkårene',offer.source))+
    details('lifetime','Hele lånets løpetid',table('lifetime-table','Hele lånets løpetid',[
      ['Renter og lånegebyrer',money(standard.quote?.expense),money(campaign.quote?.expense)],
      ['Totalt for bil og lån',money(standard.quote?.total),money(campaign.quote?.total)]
    ]))+'</section>';
}

function costScenarios(settings,car) {
  const cases = ownershipScenarios(settings,car);
  const badge = scenario=>'<div><dt>'+scenario.label+'</dt><dd>'+
    esc(nok(scenario.estimate?.monthly))+'</dd></div>';
  const factor = scenario=>{
    const energyPrice = scenario.inputs.powerShare===0 ? nok(scenario.settings.fuelPrice)+'/l' :
      decimal(scenario.settings.electricityPrice)+' kr/kWh hjemme · '+decimal(scenario.settings.awayElectricityPrice)+' kr/kWh borte' +
      (scenario.inputs.powerShare<100 ? ' · '+decimal(scenario.settings.fuelPrice)+' kr/l' : '');
    return '<div><dt>'+scenario.label+'</dt><dd>'+esc(pct(scenario.inputs.resalePercent)+' salgsverdi · '+
      (scenario.estimate?.financed > 0 ? pct(scenario.inputs.promotion?.afterRate ?? scenario.settings.rate)+
      (scenario.inputs.promotion ? ' rente etter kampanje · ' : ' rente · ') : '')+energyPrice)+'</dd></div>';
  };
  return '<p class="muted small scenario-unit">Eierkostnad per måned</p>' +
    '<dl class="scenario-grid" aria-label="Eierkostnad per måned i tre scenarioer">'+cases.map(badge).join('')+'</dl>' +
    '<dl class="scenario-factors">'+cases.map(factor).join('')+'</dl>';
}

function saveDrive(explicit = false) {
  clearTimeout(noteTimer);
  noteTimer = null;
  const form = $('drive-form');
  if (!form) return;
  const id = current().id;
  const data = new FormData(form);
  const old = journey.notes[id];
  const note = savedNote({...old,text:data.get('note'),checks:data.getAll('checks')});
  if (!old && !note.text.trim() && !note.checks.length && !note.price && !explicit) return;
  journey.notes[id] = note;
  if (!journey.favorites.includes(id)) journey.favorites.push(id);
  recordPrices();
  const stored = save();
  $('drive-save-status').textContent = stored ? 'Lagret på enheten.' : 'Kunne ikke lagre. Trykk Ferdig for å prøve igjen.';
  return stored;
}
function share(text) {
  if (native('share', text)) return;
  if (navigator.share) navigator.share({text}).catch(() => {});
  else openSheet('Del', '<label>Kopier teksten<textarea readonly rows="6">' + esc(text) + '</textarea></label>');
}

function recordRecent(id) {
  if (journey.recent[0]===id) return;
  journey.recent = addRecent(journey.recent,id);
  save();
}

async function copyText(text) {
  const status = $('sheet-copy-status');
  try {
    if (!native('copy-text',text)) await navigator.clipboard.writeText(text);
    if (status?.isConnected) status.textContent = 'Kopiert';
  } catch {
    if (!status?.isConnected) return;
    const field = $('sheet').querySelector('textarea');
    if (field) field.hidden = false;
    field?.focus();
    field?.select();
    if (status?.isConnected) status.textContent = 'Teksten er markert. Velg Kopier.';
  }
}

function summarySheet(ids, {savedCalculation = false, quoteId = ''} = {}) {
  const live = $('cost-form') ? readCostForm($('cost-form')) : null;
  const entries = ids.map(id=>{
    const car = byId.get(id);
    const offers = journey.quotes[id] ?? [];
    const chosenQuote = quoteId ? offers.find(value=>value.id===quoteId) : null;
    if (!car) return chosenQuote && {title:id.replaceAll('-',' '),offer:chosenQuote,note:journey.notes[id]?.text};
    const item = live?.items.find(result=>result.car.id===car.id);
    const saved = journey.costs[car.id];
    const settings = live?.settings ?? savedCostSettings(saved);
    const input = saved && ownershipInputs(catalog,car,quoteFor(car.id,saved.quoteId),saved);
    const offer = chosenQuote ?? (item ? item.quote : input ? (input.useQuote ? quoteFor(car.id,input.quoteId) : null) : offers.find(value=>activeQuote(value)));
    const promotion = input?.promotion && {...input.promotion,setup:input.campaignSetup,monthlyFee:input.campaignFee};
    const matchesSaved = !chosenQuote || (input?.useQuote && input.quoteId===chosenQuote.id && activeQuote(chosenQuote));
    const estimate = item ? item.estimate : input && matchesSaved ? ownershipCost(settings,{...input,promotion}) : null;
    const amount = item ? item.values.price : input ? input.price : priceFor(car).value;
    const source = item ? item.info.label : input ? ownershipPriceInfo(input.price,input,offer,input.useQuote).label : priceStatus(priceFor(car));
    return {title:carTitle(car)+' · '+car.trim,price:amount==null ? 'Pris avventes' : nok(amount)+' · '+source,offer,
      estimate:estimate && {monthly:estimate.monthly,years:settings.years,annualKm:settings.annualKm},note:journey.notes[car.id]?.text};
  }).filter(Boolean);
  if (!entries.length) return;
  const preview = includeNotes=>entries.map(entry=>'<article><h3>'+esc(entry.title)+'</h3>'+
    summaryParts(entry,includeNotes).map(line=>'<p>'+esc(line)+'</p>').join('')+'</article>').join('');
  const carId = ids[0];
  const openCost = savedCalculation ? labelButton(costDrafts.has(carId) ? 'Fortsett kladden' : 'Åpne beregningen','edit-saved-cost','btn primary wide','data-id="'+esc(carId)+'"','wallet') : '';
  openSheet(savedCalculation ? 'Lagret beregning' : 'Kjøpsoppsummering','<form id="summary-form" class="stack"><div id="summary-preview" class="share-preview" aria-label="Forhåndsvisning">'+
    preview(false)+'</div><textarea name="summary" aria-label="Tekst til kopiering" readonly hidden rows="6">'+esc(summaryText(entries,false))+'</textarea>'+
    (entries.some(item=>item.note?.trim()) ? '<label class="check"><input name="includeNotes" type="checkbox"> Ta med korte notater</label>' : '')+
    openCost+'<div class="sheet-actions"><button type="submit" class="btn '+(savedCalculation ? 'outline' : 'primary')+'">'+icon('share')+'Del oppsummeringen</button>'+
    labelButton('Kopier tekst','copy-summary','btn outline')+'</div><p class="muted small" id="sheet-copy-status" role="status"></p></form>');
  const form = $('summary-form');
  form.elements.includeNotes?.addEventListener('change',event=>{
    form.elements.summary.value = summaryText(entries,event.target.checked);
    $('summary-preview').innerHTML = preview(event.target.checked);
    $('sheet-copy-status').textContent = '';
  });
}

function questionsSheet(id,quoteId) {
  const quote = journey.quotes[id]?.find(item=>item.id===quoteId);
  const car = byId.get(id);
  const title = car ? carTitle(car)+' · '+car.trim : id;
  const questions = quoteQuestions(quote);
  const text = 'Hei! Jeg vurderer '+title+'.\n\n'+questions.map(question=>'• '+question).join('\n');
  openSheet('Spør forhandleren','<div class="stack"><p class="sheet-vehicle">'+esc(title)+'</p><ul class="dealer-list">'+
    questions.map(question=>'<li>'+esc(question)+'</li>').join('')+'</ul><textarea id="dealer-questions" aria-label="Spørsmål til kopiering" hidden readonly rows="6">'+esc(text)+
    '</textarea>'+labelButton('Kopier spørsmål','copy-questions','btn primary')+
    '<p class="muted small" id="sheet-copy-status" role="status"></p></div>');
}

function reportSheet(car,key) {
  const spec = fieldSpecs.find(([,name])=>name===key);
  if (!spec && key!=='price') return;
  const label = spec?.[0] ?? 'Kontantpris';
  const value = spec ? displaySpec(car,spec[1],spec[2]) : priceText(car);
  const source = key==='price' ? priceFor(car).source : key==='chargeMinutes' ? car.chargeTimeSource :
    ['lengthMm','widthMm','mirrorWidthMm'].includes(key) ? car.dimensionsSource : car.specSource;
  const subject = 'Katalogrettelse · '+carTitle(car)+' · '+label;
  const initial = ['Variant: '+carTitle(car)+' · '+car.trim,'I guiden: '+label+' · '+value,
    httpsUrl(source || car.maker) && 'Kilde: '+httpsUrl(source || car.maker),
    build.origin && 'Bilside: '+build.origin+carHref(car.id),'','Riktig tall eller lenke: '].filter(value=>value!==false).join('\n');
  openSheet('Meld feil','<form id="report-form" class="stack" data-subject="'+esc(subject)+'"><label>E-postutkast'+
    '<textarea name="message" rows="8" maxlength="2600" required>'+esc(initial)+'</textarea></label>'+
    '<button type="submit" class="btn primary">Åpne e-postutkast</button></form>');
}

function huntContents(state,drafts) {
  const ids = [...new Set([...state.compare,...state.favorites,...Object.keys(state.quotes).filter(id=>state.quotes[id].length),
    ...Object.keys(state.notes),...Object.keys(state.costs),...drafts.flatMap(([key])=>key.split(','))])];
  const offers = Object.values(state.quotes).reduce((sum,items)=>sum+items.length,0);
  const counts = [ids.length && resultLabel(ids.length,false),offers && offers+' tilbud',
    state.searches.length && state.searches.length+(state.searches.length===1?' lagret søk':' lagrede søk'),
    drafts.length && drafts.length+(drafts.length===1?' kladd':' kladder')].filter(Boolean);
  return {ids,label:counts.join(' · ') || (state.searchProgress ? 'Påbegynt søk' : 'Lagrede valg')};
}

function archivePage() {
  return '<section class="section page-head"><h1>Arkiv</h1></section><section class="section stack">' +
    (journey.archives.length ? journey.archives.map(item=>{
      const date = new Intl.DateTimeFormat('nb-NO',{dateStyle:'medium'}).format(item.at);
      const {ids,label} = huntContents(item.state,item.drafts);
      return '<article class="panel archive-card"><p class="muted small">'+esc(date)+'</p><h2>'+esc(item.name)+'</h2><p>'+esc(label)+'</p>'+
        (ids.length ? '<details class="archive-cars"><summary>Se bilene</summary><ul>'+ids.map(id=>{
          const car=byId.get(id);
          return '<li>'+(car ? '<span class="archive-photo">'+photo(car)+'</span><span><strong>'+esc(carTitle(car))+'</strong><small>'+esc(car.trim)+'</small></span>' :
            '<span>'+esc(id.replaceAll('-',' '))+'<small>Ute av katalogen</small></span>')+'</li>';
        }).join('')+'</ul></details>' : '')+
        labelButton('Åpne biljakt','reopen-archive','btn outline','data-id="'+esc(item.id)+'" aria-label="Åpne biljakt '+esc(item.name)+'"','archive')+'</article>';
    }).join('') : '<p class="panel muted">Ingen arkiverte biljakter.</p>')+'</section>';
}

function huntSheet(reopen) {
  const archive = journey.archives.find(item=>item.id===reopen);
  const needsName = hasHuntData(journey,[...costDrafts]);
  if (!archive && journey.archives.length>=archiveLimit) {
    toast('Arkivet har plass til '+archiveLimit+' biljakter.');
    return;
  }
  openSheet(archive ? 'Åpne '+archive.name : 'Arkiver biljakten',
    '<form id="hunt-form" class="stack" data-archive="'+esc(archive?.id ?? '')+'">' +
    (needsName ? '<div class="hunt-context"><strong>Biljakten du arkiverer</strong><p>'+esc(huntContents(journey,[...costDrafts]).label)+'</p></div>'+
      '<label>Navn i arkivet<input name="name" maxlength="90" required value="'+
      esc(carsFor(journey.compare.length ? journey.compare : journey.favorites).slice(0,2).map(carTitle).join(' og ') || 'Biljakt')+'"></label>' : '')+
    (Object.keys(journey.reminders).length ? '<p class="muted small">Arkivering avslutter påminnelser i denne biljakten.</p>' : '')+
    '<div class="sheet-actions"><button type="submit" class="btn primary">'+(archive ? needsName ? 'Arkiver og åpne' : 'Åpne' : 'Arkiver og start ny')+'</button>'+
    labelButton('Avbryt','close','btn outline')+'</div></form>');
}

function switchHunt(name,reopen) {
  const result = changeHunt(journey,[...costDrafts],{id:newId('biljakt'),name,at:Date.now(),reopen});
  if (!result || !save(result.state)) return;
  for (const key of Object.keys(journey.reminders)) native('cancel-reminder',key);
  journey = result.state;
  costDrafts.clear();
  for (const entry of result.drafts) costDrafts.set(...entry);
  persistDrafts();
  for (const [id] of tabs) tabStacks.set(id,[{type:id}]);
  activeTab = reopen ? 'saved' : 'home';
  stack = tabStacks.get(activeTab);
  filters = {...firstFilters};
  count = pageSize;
  trackingSearch = false;
  resumeSearchOnOpen = true;
  filterDraft = null;
  searchListScroll = 0;
  sheetReturn = null;
  undoAction = null;
  $('sheet').close();
  render();
  toast(reopen ? 'Biljakten er åpnet' : 'Biljakten er arkivert');
}
function refreshCarActions(action, ids, focus) {
  if (!$('results')) {
    render({keepScroll:true,focus:false});
    restoreFocus(focus);
    return;
  }
  const favorite = action==='favorite';
  const selected = favorite ? journey.favorites : journey.compare;
  for (const button of $('screen').querySelectorAll('[data-do="'+action+'"]')) {
    const id = button.dataset.id;
    const car = byId.get(id);
    if (!ids.includes(id) || !car) continue;
    const pressed = selected.includes(id);
    const glyph = button.classList.contains('glyph');
    button.setAttribute('aria-pressed',String(pressed));
    if (glyph) {
      const label = favorite ? pressed ? 'Fjern fra lagrede biler' : 'Lagre' :
        pressed ? 'Fjern fra sammenligning' : 'Sammenlign';
      button.setAttribute('aria-label',label+' '+carTitle(car)+' · '+car.trim);
    }
    if (!favorite && button.closest('.detail-comparison')) {
      const open = button.parentElement.querySelector('[data-do="my-comparison"]');
      open.hidden = !pressed;
      button.className = pressed ? 'btn outline' : 'btn primary';
      button.innerHTML = icon(pressed ? 'close' : 'compare')+(pressed ? 'Fjern fra sammenligning' : 'Sammenlign bil');
      continue;
    }
    button.innerHTML = button.classList.contains('card-compare') ? cardCompareContent(pressed) : icon(favorite ? 'heart' : pressed ? 'check' : 'compare')+
      (glyph ? '' : pressed ? 'I sammenligning' : 'Sammenlign bil');
  }
  if (!favorite) {
    renderNav();
    updateSearchSelection();
  }
  if (focus && document.activeElement!==document.querySelectorAll(focus.selector)[focus.index]) {
    restoreFocus(focus);
  }
}

function replaceComparison(oldId, newId) {
  const previous = journey.compare;
  if (previous.length!==3 || !previous.includes(oldId) || previous.includes(newId) || !byId.has(newId)) return;
  const next = previous.map(id=>id===oldId ? newId : id);
  if (!save({...journey,compare:next,resumeMode:'compare'})) return;
  journey.compare = next;
  journey.resumeMode = 'compare';
  const focus = sheetReturn;
  $('sheet').close();
  refreshCarActions('compare-toggle',[oldId,newId],focus);
  toast('Sammenligningen er oppdatert',()=>{
    if (journey.compare!==next || !save({...journey,compare:previous})) return;
    journey.compare = previous;
    refreshCarActions('compare-toggle',[oldId,newId],focus);
  });
}

function toggle(action, id, trigger) {
  const key = action === 'favorite' ? 'favorites' : 'compare';
  const old = journey[key];
  const present = old.includes(id);
  const focus = focusKey(trigger);
  if (!present && key === 'compare' && old.length >= 3) {
    const candidate = byId.get(id);
    if (!candidate) return;
    openSheet('Hvilken bil vil du bytte ut?', '<p class="muted">Legg inn '+esc(carTitle(candidate)+' · '+candidate.trim)+
      '</p><div class="variant-list">'+old.map(oldId=>{
        const car = byId.get(oldId);
        return '<button type="button" class="swap-choice" data-do="replace-compare" data-id="'+esc(oldId)+
          '" data-replacement="'+esc(id)+'"><span><strong>'+esc(car ? carTitle(car) : 'Variant ute av katalogen')+
          '</strong><small>'+esc(car?.trim ?? oldId.replaceAll('-',' '))+'</small></span>'+icon('arrow')+'</button>';
      }).join('')+'</div>');
    sheetReturn = focus;
    return;
  }
  const previousWatches = journey.priceWatches;
  const previousActivity = journey.resumeMode;
  const watch = previousWatches[id];
  journey[key] = present ? old.filter(item => item !== id) : [...old, id];
  if (key==='compare' && journey.compare.length) journey.resumeMode = 'compare';
  if (key==='favorites') {
    journey.priceWatches = {...previousWatches};
    if (present) delete journey.priceWatches[id];
    else recordPrices();
  }
  if (!save()) {
    journey[key] = old;
    journey.priceWatches = previousWatches;
    journey.resumeMode = previousActivity;
    return;
  }
  refreshCarActions(action,[id],focus);
  const undo = present ? ()=>{
    if (journey[key].includes(id) || key==='compare' && journey.compare.length>=3) return;
    journey[key].splice(old.indexOf(id),0,id);
    if (key==='favorites' && watch) journey.priceWatches[id] = watch;
    save();
    refreshCarActions(action,[id],focus);
  } : null;
  toast(key==='compare' ? present ? 'Fjernet fra sammenligning' : 'Lagt til i sammenligning' :
    present ? 'Fjernet fra lagrede biler' : 'Lagret',undo);
}
function updateCatalogInfo() {
  const status = $('catalog-status');
  if (!status) return;
  status.textContent = catalogStatus(catalogSource,catalogCheck);
  $('catalog-date').textContent = 'Katalog datert '+dateLabel(catalog.updated)+'.';
  const button = $('catalog-refresh');
  if (button) {
    button.disabled = refreshRunning;
    button.textContent = refreshRunning ? 'Sjekker katalogen …' : 'Se etter oppdatering';
  }
}

async function refresh(manual = false) {
  const interval = catalogCheck==='offline' ? 60 * 1000 : 6 * 60 * 60 * 1000;
  if (!build.origin || refreshRunning || (!manual && Date.now()-checkedAt<interval)) return;
  refreshRunning = true;
  checkedAt = Date.now();
  catalogCheck = 'pending';
  updateCatalogInfo();
  try {
    const options = {signal:AbortSignal.timeout(7000),credentials:'omit',redirect:'error',cache:'no-cache'};
    let response;
    try { response = await fetch(build.origin + '/api/v1/mobile.json',options); }
    catch (error) { if (options.signal.aborted) throw error; }
    if (!response || response.status === 404) response = await fetch(build.origin + '/api/v1/catalog.json',options);
    if (!response.ok) throw new Error();
    const body = await response.text();
    if (body.length > 4000000) throw new Error();
    const data = JSON.parse(body);
    if (!validCatalog(data)) throw new Error();
    publishedIds = new Set(data.cars.map(car => car.id));
    if (!newerCatalog(data,catalog)) {
      catalogCheck = 'current';
      return;
    }
    installCatalog(data,'online');
    catalogCheck = undefined;
    setStorage(catalogKey, data);
    if (recordPrices()) save();
    if (['home','saved'].includes(current().type) && !$('sheet').open && !document.activeElement?.closest?.('.home-controls')) {
      const focus = focusKey(document.activeElement);
      const backupOpen = $('backup-panel')?.open;
      const privateOption = $('backup-private');
      const includePrivate = privateOption?.checked;
      const privateFocused = privateOption && privateOption===document.activeElement;
      render({keepScroll:true,focus:false});
      if (backupOpen) $('backup-panel').open = true;
      if (privateOption) $('backup-private').checked = includePrivate;
      if (privateFocused) $('backup-private').focus({preventScroll:true});
      else restoreFocus(focus);
    }
    if (current().type === 'search' && document.activeElement?.id !== 'query') showResults();
  } catch {
    if (catalogCheck==='pending') catalogCheck = 'offline';
  } finally {
    refreshRunning = false;
    updateCatalogInfo();
  }
}
const presets = {
  budget:{price:'350000',sort:'price'},family:{boot:'450'},range:{range:'450',fuel:'Elbil',sort:'range'},
  tow:{tow:'1200'},verified:{verified:'1'}
};
const exploreTopics = [
  ['budget','Biler på budsjett','Inntil 350 000 kr','Volvo','EX30','wallet'],
  ['family','Familiebiler','Fra 450 liter bagasje','Škoda','Enyaq','car'],
  ['range','Lang rekkevidde','Fra 450 km WLTP','Kia','EV3','bolt'],
  ['tow','Med tilhenger','Fra 1 200 kg','Tesla','Model Y','tow']
];

function startSearch(preset = {}) {
  openSearch({filters:preset});
}

function openMyComparison() {
  delete tabStacks.get('compare')[0].sharedIds;
  selectTab('compare',{root:true,top:true});
}

function openSearch(search) {
  const returnHomeFocus = activeTab==='home' && (document.activeElement?.closest?.('#home-search,#home-suggestions') ?
    {selector:'#home-query',index:0} : focusKey(document.activeElement));
  selectTab('search',{fresh:true,search});
  stack[0].returnHomeFocus = returnHomeFocus;
}

function searchDescription(values,limit = Infinity) {
  return [values.q.trim(),values.brand,values.body,values.price && 'Inntil ' + nok(Number(values.price)),
    values.priceMin && 'Fra ' + nok(Number(values.priceMin)),values.fuel,values.drive,
    values.range && measure(Number(values.range),'km WLTP'),values.winterRange && measure(Number(values.winterRange),'km målt vinterrekkevidde'),
    values.boot && measure(Number(values.boot),'l bagasje'),
    values.tow && measure(Number(values.tow),'kg henger'),values.seats && values.seats + ' seter eller mer',
    ...serviceFilterKeys.map(key=>serviceFilterLabel(key,values[key])),
    values.offer && 'Kampanje',values.rate && 'Kampanjerente',values.china && 'Kinesiske elbilmerker',values.verified && 'Sjekket pris',
    values.estimate && 'Med prisanslag',values.highlight && 'Fremhev '+catalogHighlights[values.highlight],
    showLabels[values.show],values.sort!==firstFilters.sort && catalogSorts[values.sort],
    values.availability==='' ? 'Alle salgsstatuser' : values.availability].filter(Boolean).slice(0,limit).join(' · ');
}

let searchInputPending = false;

function flushSearchProgress(activate = true) {
  clearTimeout(searchProgressTimer);
  if (!trackingSearch || activeTab!=='search' || !$('results')) return;
  const scroll = readSearchScroll();
  const progress = normalizeSearchProgress({filters,scroll,count});
  const mode = (activate || searchInputPending) && progress ? 'search' : journey.resumeMode;
  searchInputPending = false;
  if (JSON.stringify(progress)===JSON.stringify(journey.searchProgress) && mode===journey.resumeMode) return;
  journey.searchProgress = progress;
  journey.resumeMode = mode;
  save();
}

function queueSearchProgress() {
  if (activeTab!=='search' || !$('results')) return;
  clearTimeout(searchProgressTimer);
  searchProgressTimer = setTimeout(()=>flushSearchProgress(false),250);
}

function saveSearch() {
  const query = searchQuery();
  const label = searchDescription(filters);
  if (journey.searches.some(item=>item.query===query)) { toast('Søket er allerede lagret'); return; }
  if (journey.searches.length>=12) { toast('Fjern et lagret søk før du lagrer et nytt.'); return; }
  const searches = createBackup({searches:[{query,label},...journey.searches]},false).searches;
  const next = {...journey,searches};
  if (!save(next)) return;
  journey = next;
  const key=focusKey(document.activeElement);
  showResults();
  restoreFocus(key);
  toast('Søket er lagret');
}

function importBackup(text) {
  try {
    const merged = mergeMobileBackup(journey,text);
    const next = merged.state;
    if (!save(next)) return;
    journey = next;
    if (current().type === 'saved') {
      const wasManaging = $('backup-panel').open;
      current().managementOpen = wasManaging;
      render({keepScroll:true,focus:false});
      if (wasManaging) $('backup-panel').querySelector('[data-do="backup-import"]').focus();
      else $('screen').focus({preventScroll:true});
    }
    toast('Kopien er lagt til.' + (merged.overflow ? ' Ekstra sammenligningsbiler ligger i Lagret.' : '') +
      (merged.conflicts ? ' Lokale opplysninger ble beholdt der de var forskjellige.' : '') +
      (merged.archiveOverflow ? ' Arkivet er fullt. Noen biljakter er bare i kopien.' : ''));
  } catch (error) {
    toast(error instanceof SyntaxError ? 'Kunne ikke lese sikkerhetskopien.' : error.message);
  }
}
function launchRoute(route) {
  if (!initialized) { queuedRoute = route; return; }
  if (['search','saved','compare'].includes(route)) {
    if (route==='compare') delete tabStacks.get('compare')[0].sharedIds;
    selectTab(route,{root:true});
    return;
  }
  if (typeof route !== 'string' || route.length>4102) return;
  if (route.startsWith('share:')) {
    const text = route.slice(6);
    const direct = sharedRoute(text.match(/https:\/\/[^\s<>"]+/)?.[0],build.origin);
    if (direct) { launchRoute(text.match(/https:\/\/[^\s<>"]+/)[0]); return; }
    const matches = incomingDealerCars(catalog,text);
    startSearch();
    openSheet('Finn bilen fra lenken',matches.length ?
      '<div class="stack">'+matches.map(({car,exact,label})=>exact
        ? labelButton(carTitle(car)+' · '+car.trim,'detail','btn outline','data-id="'+esc(car.id)+'"','car')
        : labelButton(label,'search-incoming','btn outline','data-id="'+esc(car.id)+'"','car')).join('')+'</div>' :
      '<div class="stack"><p>Vi fant ingen sikker modell. Søk på merke eller modell.</p>'+
      labelButton('Søk selv','close','btn primary')+'</div>');
    return;
  }
  if (/^drive:[a-z0-9-]+$/.test(route)) {
    selectTab('saved',{root:true});
    go('drive',route.slice(6));
    return;
  }
  if (/^quotes:[a-z0-9-]+$/.test(route)) {
    selectTab('saved',{root:true});
    go('quotes',route.slice(7));
    return;
  }
  const target = sharedRoute(route,build.origin);
  if (!target) return;
  if (target.type==='detail') {
    selectTab('search',{root:true});
    go('detail',target.id);
  } else {
    tabStacks.get('compare')[0].sharedIds = target.ids;
    selectTab('compare',{root:true});
  }
}

function openReminder(id,key) {
  const quote = (journey.quotes[id] ?? []).find(item=>key==='quote.'+id+'.'+item.id);
  const old = journey.reminders[key]?.at;
  const next = new Date();
  next.setDate(next.getDate()+1);
  next.setHours(10,0,0,0);
  const deadline = quote?.until ? new Date(quote.until+'T23:59:59').getTime() : Infinity;
  const morning = new Date(quote?.until ? quote.until+'T10:00:00' : next);
  const before = new Date(morning);
  before.setDate(before.getDate()-1);
  const dayAfter = new Date(next);
  dayAfter.setDate(dayAfter.getDate()+1);
  const now = Date.now();
  const firstMinute = Math.ceil((now+1)/60000)*60000;
  if (firstMinute>deadline) {
    toast('Det er for sent å sette en påminnelse før tilbudet utløper.');
    return;
  }
  const choices = (quote?.until ? [['Dagen før kl. 10',before],['Fristdagen kl. 10',morning]] :
    [['I morgen kl. 10',next],['Overmorgen kl. 10',dayAfter]]).filter(([,date])=>date.getTime()>now);
  const localTime = timestamp=>{
    const date = new Date(timestamp);
    return new Date(timestamp - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  };
  const defaultTime = Math.min(Math.max(morning.getTime(),now+15*60000),deadline);
  const value = localTime(old>now && old<=deadline ? old : defaultTime);
  const car = byId.get(id);
  openSheet(quote ? 'Påminnelse om tilbudsfrist' : 'Påminnelse om prøvekjøring',
    '<form id="reminder-form" class="stack" data-id="'+esc(id)+'" data-key="'+esc(key)+'"><div class="reminder-context">'+icon('calendar')+
    '<div><strong>'+esc(car ? carTitle(car)+' · '+car.trim : id.replaceAll('-',' '))+'</strong>'+
    (quote ? '<small>'+esc([quote.dealer,quote.until && 'Frist '+dateLabel(quote.until)].filter(Boolean).join(' · '))+'</small>' : '')+'</div></div>'+
    (choices.length ? '<div class="time-choices" role="group" aria-label="Foreslåtte tidspunkter">'+choices.map(([label,date])=>
      labelButton(label,'reminder-time','pill','data-id="'+localTime(date)+'" aria-pressed="'+(localTime(date)===value)+'"')).join('')+'</div>' : '')+
    '<label>Dato og klokkeslett<input name="when" type="datetime-local" required min="'+localTime(firstMinute)+'"'+
    (Number.isFinite(deadline) ? ' max="'+localTime(deadline)+'"' : '')+' value="'+value+'"></label>'+
    '<button type="submit" class="btn primary">'+(old>now ? 'Oppdater påminnelse' : 'Sett påminnelse')+'</button>'+
    (old ? labelButton('Fjern påminnelse','cancel-reminder','quiet','data-key="'+esc(key)+'"') : '') + '</form>');
}

document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href]');
  if (anchor && native('open', anchor.href)) { event.preventDefault(); return; }
  const button = event.target.closest('button[data-do]');
  if (!button) return;
  const {do:action,id} = button.dataset;
  const car = byId.get(id);
  switch (action) {
    case 'undo': {
      const undo = undoAction;
      undoAction = null;
      if (!undo) break;
      $('screen').focus({preventScroll:true});
      undo();
      toast('Gjenopprettet');
      break;
    }
    case 'drive-next': {
      const form = $('drive-form');
      const field = form.querySelector('[name="checks"][value="'+CSS.escape(id)+'"]');
      field.checked = true;
      refreshDriveStep(form);
      saveDrive();
      ($('drive-next').querySelector('button') ?? $('drive-checklist').querySelector('summary')).focus();
      break;
    }
    case 'saved-calculation': if (car && journey.costs[id]) summarySheet([id],{savedCalculation:true}); break;
    case 'edit-saved-cost': {
      const row = $('screen').querySelector('[data-do="saved-calculation"][data-id="'+CSS.escape(id)+'"]');
      if (car && row) go('cost',id,row);
      break;
    }
    case 'purchase-summary':
      summarySheet(id ? [id] : current().type==='cost' ? current().ids : compareIds(),{quoteId:button.dataset.quote});
      break;
    case 'dealer-questions': questionsSheet(id,button.dataset.quote); break;
    case 'copy-questions': copyText($('dealer-questions').value); break;
    case 'copy-summary': copyText($('summary-form').elements.summary.value); break;
    case 'report': if (car) reportSheet(car,button.dataset.field); break;
    case 'archives': go('archives',null,button); break;
    case 'archive': huntSheet(); break;
    case 'reopen-archive': huntSheet(id); break;
    case 'search-incoming': if (car) startSearch({q:carTitle(car),availability:''}); break;
    case 'tab':
      if (activeTab===id) selectTab(id,{root:true,top:true});
      else selectTab(id,{root:id==='home'});
      break;
    case 'my-comparison': openMyComparison(); break;
    case 'saved-costs':
      tabStacks.get('saved')[0].savedSection = 'drafts';
      selectTab('saved',{root:true,top:true});
      if (car && journey.costs[id]) {
        $('screen').querySelector('[data-do="saved-calculation"][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
        summarySheet([id],{savedCalculation:true});
      }
      break;
    case 'open-tab-root': selectTab(id,{root:true}); break;
    case 'back': back(); break;
    case 'close': $('sheet').close(); break;
    case 'search-start': startSearch(); break;
    case 'preset': startSearch(presets[id]); break;
    case 'sort': sortSheet(); break;
    case 'apply-sort':
      if (!Object.hasOwn(catalogSorts,id)) break;
      filters.sort = id;
      count = pageSize;
      $('sheet').close();
      showResults();
      trackingSearch = true;
      flushSearchProgress();
      break;
    case 'result-layout':
      searchLayout = id;
      setStorage('bilkjopsguide.result-layout.v1',id);
      for (const option of button.parentElement.querySelectorAll('button')) {
        option.setAttribute('aria-pressed',String(option===button));
      }
      const results = $('result-cards').querySelector('.result-grid,.result-list');
      if (results) results.className = 'compact-list result-' + id;
      break;
    case 'expand-photo':
      if (car) openCarPhotos(car);
      break;
    case 'gallery-photo': {
      const photos = galleryPhotos(car);
      const index = Number(button.dataset.index);
      if (!photos[index] || !$('gallery-frame')) break;
      $('gallery-frame').innerHTML = galleryFrame(car,photos[index],index,photos.length);
      for (const option of button.parentElement.querySelectorAll('button')) {
        option.setAttribute('aria-pressed',String(option===button));
      }
      break;
    }
    case 'find-more': selectTab('search',{root:true}); break;
    case 'compare-picker': comparePicker(); break;
    case 'compare-more': {
      const first = $('compare-hits').querySelectorAll('[data-do="compare-add"]').length;
      updateCompareHits(Number(button.dataset.limit));
      $('compare-hits').querySelectorAll('[data-do="compare-add"]')[first]?.focus();
      break;
    }
    case 'compare-add':
      if (car && !current().sharedIds && journey.compare.length<3 && !journey.compare.includes(id)) {
        sheetReturn = null;
        $('sheet').close();
        toggle('compare-toggle',id,document.querySelector('[data-do="compare-picker"]'));
        if (!journey.compare.includes(id)) break;
        if ($('results')) openMyComparison();
        else if (journey.compare.length===1) {
          document.querySelector('[data-do="compare-picker"]')?.focus({preventScroll:true});
          comparePicker();
          break;
        }
        document.querySelector('.compare-picks [data-do="detail"][data-id="'+CSS.escape(id)+'"]')?.focus({preventScroll:true});
      }
      break;
    case 'more':
      if ($('results')) {
        const previous = count;
        const keyboardFocus = button.matches(':focus-visible');
        count += pageSize;
        showResults();
        if (keyboardFocus) $('result-cards').querySelectorAll('.compact-main')[previous]?.focus();
        flushSearchProgress();
      }
      else {
        const previous = new Set([...$('matches').querySelectorAll('.compact-main')].map(item=>item.dataset.id));
        const keyboardFocus = button.matches(':focus-visible');
        current().buyerLimit = (current().buyerLimit ?? 6) + pageSize;
        render({keepScroll:true,focus:false});
        if (keyboardFocus) [...$('matches').querySelectorAll('.compact-main')].find(item=>!previous.has(item.dataset.id))?.focus();
      }
      break;
    case 'buyer': go('buyer',null,button); break;
    case 'buyer-budget': {
      const form = $('buyer-form');
      form.elements.price.value = id==='0' ? '' : id;
      updateBuyerForm(form,true);
      break;
    }
    case 'buyer-resolve': {
      const form = $('buyer-form');
      if (id==='fuel') {
        form.elements.range.value = '';
        if (form.elements.priority.value==='range') form.elements.priority.value = 'price';
      } else {
        form.elements.fuel.value = '';
      }
      updateBuyerForm(form,true);
      form.querySelector('[type="submit"]').focus();
      break;
    }
    case 'buyer-edit': back(); break;
    case 'buyer-adjust': {
      const needs = current().buyerDraft ?? journey.criteria;
      const adjustment = buyerAdjustments(catalog,needs).find(item=>item.key===id);
      if (adjustment) showBuyerMatches({...needs,[id]:adjustment.value});
      break;
    }
    case 'detail': case 'drive': case 'cost': case 'quotes': go(action,id,button); break;
    case 'cost-from-quote':
      if (car && quoteFor(id,button.dataset.quote)) go('cost',id,button);
      break;
    case 'cost-edit-equity': {
      const fields = $('cost-form').elements;
      const field = fields.depositUnit.value==='cash' ? fields.depositCash : fields.depositPercent;
      field.focus({preventScroll:true});
      revealFocus(field);
      break;
    }
    case 'cost-select-loan': {
      const field = $('cost-form')?.querySelector('[data-cost-id="' + CSS.escape(id) + '"] [name="offerId"]');
      const offerId = button.dataset.offer;
      if (!field || ![...field.options].some(option=>option.value===offerId)) break;
      field.value = offerId;
      field.dispatchEvent(new Event('change',{bubbles:true}));
      const heading = $('loan-options-' + id);
      heading?.focus({preventScroll:true});
      if (heading) revealFocus(heading);
      break;
    }
    case 'resume-draft': {
      const draft = id ? resumableCostDrafts(costDrafts,byId).find(item=>item.key===id) : latestDraft();
      if (draft) {
        go('cost',null,button,draft);
        if (journey.resumeMode!=='cost') {
          journey.resumeMode = 'cost';
          save();
        }
      }
      break;
    }
    case 'resume-search':
      if (journey.searchProgress) openSearch(journey.searchProgress);
      break;
    case 'leave-shared': delete current().sharedIds; render(); break;
    case 'info': go('info',null,button); break;
    case 'filters': filterSheet(); break;
    case 'filters-more': filterSheet(true); break;
    case 'filters-service': filterSheet(false,true); break;
    case 'service-preset': {
      const form = $('filter-form');
      toggleServicePreset(form,button);
      updateFilterPreview();
      rememberFilterDraft(form);
      break;
    }
    case 'filter-budget': {
      const form = $('filter-form');
      form.elements.price.value = id;
      updateFilterPreview();
      rememberFilterDraft(form);
      break;
    }
    case 'remove-sheet-filter': {
      const form = $('filter-form');
      const field = form.elements[id];
      if (field.type==='checkbox') field.checked = false;
      else field.value = firstFilters[id] ?? '';
      if (!form.elements.price.value && !form.elements.priceMin.value) form.elements.estimate.checked = false;
      updateFilterPreview(field);
      rememberFilterDraft(form);
      ($('sheet-filter-pills').querySelector('button') ?? $('apply-filters')).focus({preventScroll:true});
      break;
    }
    case 'reset-filters': resetFilters(); break;
    case 'clear-query':
    case 'clear-constraints':
      filterDraft = null;
      if (action==='clear-query') $('query').value = filters.q = '';
      else filters = clearSearchConstraints(filters);
      suggesting = false;
      count = pageSize;
      showResults();
      trackingSearch = true;
      flushSearchProgress();
      (button.id==='query-clear' ? $('query') : $('result-count')).focus();
      break;
    case 'home-suggestion':
      current().query = id;
      startSearch({q:id});
      $('result-count')?.focus();
      break;
    case 'relax-filter':
      filterDraft = null;
      if (button.dataset.value || id==='availability') filters[id] = button.dataset.value;
      else delete filters[id];
      count = pageSize;
      showResults();
      trackingSearch = true;
      flushSearchProgress();
      $('result-count').focus();
      break;
    case 'suggestion':
      $('query').value = id;
      filters.q = id;
      suggesting = false;
      count = pageSize;
      showResults();
      trackingSearch = true;
      flushSearchProgress();
      $('result-count').focus();
      break;
    case 'remove-filter':
      filterDraft = null;
      if (Object.hasOwn(firstFilters,id)) filters[id] = firstFilters[id];
      else delete filters[id];
      if (!filters.price && !filters.priceMin) delete filters.estimate;
      count = pageSize;
      showResults();
      trackingSearch = true;
      flushSearchProgress();
      $('filter-toggle').focus({preventScroll:true});
      break;
    case 'compare-section': case 'saved-section': {
      current()[action === 'compare-section' ? 'compareSection' : 'savedSection'] = id;
      const key = focusKey(button);
      render({keepScroll:true,focus:false});
      restoreFocus(key);
      break;
    }
    case 'variants': if (car) variantSheet(car); break;
    case 'choose-variant': {
      if (!car) break;
      sheetReturn = null;
      $('sheet').close();
      current().id = id;
      recordRecent(id);
      render({keepScroll:true,focus:false});
      const selector = $('screen').querySelector('.variant-select');
      selector?.focus({preventScroll:true});
      if (selector) revealFocus(selector);
      break;
    }
    case 'favorite': case 'compare-toggle': toggle(action,id,button); break;
    case 'replace-compare': replaceComparison(id,button.dataset.replacement); break;
    case 'share-car': if (car) share(carTitle(car) + ' · ' + car.trim + '\n' + priceText(car) +
      '\n' + priceStatus(priceFor(car)) +
      (build.origin && publishedIds.has(car.id) ? '\n' + build.origin + carHref(car.id) : '') + '\nBilkjøpsguiden'); break;
    case 'share-compare': {
      const cars = carsFor(compareIds());
      const comparisonUrl = build.origin && cars.every(item => publishedIds.has(item.id))
        ? '\n\n' + build.origin + '/sammenlign/?biler=' + cars.map(item => item.id).join(',') : '';
      share('Min sammenligning i Bilkjøpsguiden\n' + cars.map(item =>
        carTitle(item) + ' · ' + item.trim + ' · ' + priceText(item)).join('\n') + comparisonUrl);
      break;
    }
    case 'edit-quote': quoteEditor(id,button.dataset.quote); break;
    case 'show-cost-result': {
      const result = $('cost-result');
      result.focus({preventScroll:true});
      result.scrollIntoView({block:'start'});
      break;
    }
    case 'ask-remove-quote':
      button.hidden = true;
      $('confirm-remove-quote').hidden = false;
      $('confirm-remove-quote').querySelector('[data-do="cancel-remove-quote"]').focus();
      break;
    case 'cancel-remove-quote': {
      $('confirm-remove-quote').hidden = true;
      const trigger = $('quote-form').querySelector('[data-do="ask-remove-quote"]');
      trigger.hidden = false;
      trigger.focus();
      break;
    }
    case 'remove-quote': {
      const quoteId = button.dataset.quote;
      const quotes = journey.quotes[id] ?? [];
      const index = quotes.findIndex(item=>item.id===quoteId);
      if (index<0) break;
      const oldNote = journey.notes[id];
      journey.quotes[id] = quotes.filter(item=>item.id!==quoteId);
      if (quoteId==='tidligere-tilbud' && journey.notes[id]) {
        journey.notes[id] = {...oldNote,price:null,until:''};
      }
      const key = 'quote.'+id+'.'+quoteId;
      const reminder = journey.reminders[key];
      delete journey.reminders[key];
      native('cancel-reminder',key);
      save();
      $('sheet').close();
      render({keepScroll:true});
      toast('Tilbudet er fjernet',()=>{
        const currentQuotes = journey.quotes[id] ?? [];
        if (currentQuotes.length>=quoteLimit || currentQuotes.some(item=>item.id===quoteId)) return;
        currentQuotes.splice(index,0,quotes[index]);
        journey.quotes[id] = currentQuotes;
        if (quoteId==='tidligere-tilbud' && oldNote) {
          journey.notes[id] = {...journey.notes[id],price:oldNote.price,until:oldNote.until};
        }
        save();
        if (reminder?.at>Date.now()) sendReminder(id,key,reminder.at);
        render({keepScroll:true,focus:false});
      });
      break;
    }
    case 'reminder': openReminder(id,button.dataset.key); break;
    case 'reminder-time': {
      const field = $('reminder-form').elements.when;
      field.value = id;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      break;
    }
    case 'cancel-reminder':
      native('cancel-reminder',button.dataset.key);
      delete journey.reminders[button.dataset.key];
      save();
      $('sheet').close();
      render({keepScroll:true});
      toast('Påminnelsen er fjernet');
      break;
    case 'calendar':
      if (!native('calendar', 'Prøvekjøring · ' + (car ? carTitle(car) : id.replaceAll('-',' ')))) {
        toast('Kalender åpnes fra den installerte appen.');
      }
      break;
    case 'refresh': refresh(true); break;
    case 'manage-backup':
      tabStacks.get('saved')[0].managementOpen = true;
      selectTab('saved',{root:true});
      $('backup-panel').querySelector('summary').focus();
      break;
    case 'save-search': saveSearch(); break;
    case 'open-search': {
      const entry = journey.searches[Number(id)];
      if (entry) startSearch({availability:'',...Object.fromEntries(new URLSearchParams(entry.query))});
      break;
    }
    case 'remove-search': {
      const index = Number(id);
      const [removed] = journey.searches.splice(index,1);
      if (!removed) break;
      save();
      render({keepScroll:true,focus:false});
      (document.querySelector('.saved-searches button') || $('backup-panel').querySelector('summary')).focus();
      toast('Søket er fjernet',()=>{
        if (journey.searches.some(item=>item.query===removed.query) || journey.searches.length>=12) return;
        journey.searches.splice(index,0,removed);
        save();
        render({keepScroll:true,focus:false});
      });
      break;
    }
    case 'backup-export': {
      const includePrivate = $('backup-private').checked;
      const text = JSON.stringify(mobileBackup(journey,includePrivate));
      if (new TextEncoder().encode(text).length > backupLimit) {
        toast(includePrivate ? 'Kopien er for stor. Prøv å fjerne avkryssingen for private opplysninger.' :
          'Kopien er større enn 1 MB.');
      } else if (!native('export-backup',text)) { downloadBackup(text); toast('Sikkerhetskopien er klar'); }
      break;
    }
    case 'backup-import':
      if (!native('import-backup')) $('backup-file').click();
      break;
    case 'cost-adjust': openCostEditor(id,button.dataset.field); break;
    case 'use-quote': {
      const box = button.closest('[data-cost-id]');
      const choice = box.querySelector('[name="quoteId"]');
      const quote = choice ? choice.value && quoteFor(id,choice.value) : quoteFor(id,box.dataset.quoteId) ?? quoteFor(id);
      if (!quote) { toast('Velg et tilbud først.'); break; }
      applyCostQuote(box,quote);
      showCost(false,true);
      captureCostDraft();
      break;
    }
    case 'clear': openSheet('Slette lokale opplysninger?', '<p>Lagrede biler, søk, kalkulatorvalg, tilbud, notater og arkiverte biljakter slettes.</p>' +
      '<div class="sheet-actions">'+labelButton('Avbryt','close','btn outline')+
      labelButton('Slett opplysningene', 'confirm-clear', 'btn danger')+'</div>'); break;
    case 'confirm-clear': {
      const emptyJourney = normalizeJourney(null);
      if (!save(emptyJourney)) break;
      for (const key of Object.keys(journey.reminders)) native('cancel-reminder',key);
      journey = emptyJourney;
      trackingSearch = false;
      resumeSearchOnOpen = true;
      filterDraft = null;
      filters = {...firstFilters};
      count = pageSize;
      searchListScroll = 0;
      costDrafts.clear();
      undoAction = null;
      persistDrafts();
      for (const [tab] of tabs) tabStacks.set(tab,[{type:tab}]);
      stack = tabStacks.get(activeTab);
      stack.push({type:'info'});
      sheetReturn = null;
      $('sheet').close();
      render();
      toast('Lokale opplysninger er slettet');
      break;
    }
  }
});
document.addEventListener('input', event => {
  if (event.target.id==='compare-query' && !event.isComposing) updateCompareHits();
  if (event.target.id==='home-query') {
    current().query = event.target.value;
    if (!event.isComposing) homeSuggestions(event.target);
  }
  if (event.target.form?.id==='quote-form' && ['price','fees','tiresPrice'].includes(event.target.name)) updateQuotePreview(event.target.form);
  if (event.target.form?.id==='buyer-form') updateBuyerForm(event.target.form,true);
  if (event.target.form?.id==='garage-form' && $('garage-result').querySelector('.garage-result')) {
    $('garage-result').textContent = 'Målene er endret. Velg Sjekk mål for å se ny klaring.';
  }
  if (['reminder-form','report-form'].includes(event.target.form?.id)) $('sheet-status').textContent = '';
  if (event.target.form?.id==='reminder-form') {
    for (const choice of event.target.form.querySelectorAll('[data-do="reminder-time"]')) {
      choice.setAttribute('aria-pressed',String(choice.dataset.id===event.target.value));
    }
  }
  if (event.target.form?.id === 'filter-form') {
    updateFilterPreview(event.target);
    rememberFilterDraft(event.target.form);
  }
  if (event.target.form?.id === 'drive-form') {
    if (event.target.name==='checks') refreshDriveStep(event.target.form);
    clearTimeout(noteTimer);
    noteTimer = setTimeout(saveDrive, 180);
    return;
  }
  if (event.target.form?.id === 'cost-form') {
    markCostDraftEdited();
    if (event.target.name === 'depositUnit') updateCostEquity(event.target.form);
    if (event.target.name === 'price') event.target.closest('[data-cost-id]').dataset.useQuote = 'false';
    if (!['offerId','quoteId'].includes(event.target.name)) {
      captureCostDraft();
      cancelAnimationFrame(costFrame);
      costFrame = requestAnimationFrame(()=>showCost(false,true));
    }
  }
  if (event.target.id === 'query' && !event.isComposing) queueSearch(event.target.value);
});
function queueSearch(value) {
  filters.q = value;
  trackingSearch = true;
  searchInputPending = true;
  suggesting = true;
  count = pageSize;
  cancelAnimationFrame(searchFrame);
  searchFrame = requestAnimationFrame(showResults);
  queueSearchProgress();
}
document.addEventListener('keydown',event=>{
  if (!event.isComposing && event.target.id==='compare-query' && ['Enter','ArrowDown'].includes(event.key)) {
    event.preventDefault();
    $('compare-hits').querySelector('button')?.focus();
    return;
  }
  if (event.target.matches?.('.gallery-thumb') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
    event.preventDefault();
    const photos = [...event.target.parentElement.querySelectorAll('.gallery-thumb')];
    const step = event.key==='ArrowLeft' ? -1 : 1;
    const index = event.key==='Home' ? 0 : event.key==='End' ? photos.length-1 : Math.max(0,Math.min(photos.length-1,photos.indexOf(event.target)+step));
    photos[index].focus();
    photos[index].click();
    return;
  }
  if (event.isComposing || !['ArrowDown','ArrowUp','Escape'].includes(event.key)) return;
  const input = event.target.closest?.('#home-suggestions,#home-query') ? $('home-query') :
    event.target.closest?.('#search-suggestions,#query') ? $('query') : null;
  const suggestions = input && $(input.getAttribute('aria-controls'));
  if (!suggestions || suggestions.hidden) return;
  event.preventDefault();
  if (event.key==='Escape') {
    suggestions.hidden = true;
    suggesting = false;
    input.focus();
    return;
  }
  const options = [...suggestions.querySelectorAll('button')];
  const next = options.indexOf(event.target) + (event.key==='ArrowDown' ? 1 : -1);
  (next < 0 ? input : options[Math.min(next,options.length-1)])?.focus();
});
document.addEventListener('toggle',event=>{
  if (!event.target.isConnected) return;
  if (event.target.id==='buyer-extra' && current().type==='buyer') current().buyerExtra = event.target.open;
  if (event.target.id==='compare-all' && current().type==='compare') current().allNumbersOpen = event.target.open;
  if (event.target.id==='backup-panel' && current().type==='saved') current().managementOpen = event.target.open;
  if (event.target.id==='recent-cars') tabStacks.get('search')[0].recentOpen = event.target.open;
  if (event.target.id==='more-activity' && current().type==='home') current().moreActivityOpen = event.target.open;
  if (event.target.id==='compare-specs' && current().type==='compare') current().specsOpen = event.target.open;
},true);
document.addEventListener('compositionend',event=>{
  if (event.target.id === 'query') queueSearch(event.target.value);
  if (event.target.id === 'home-query') homeSuggestions(event.target);
  if (event.target.id === 'compare-query') updateCompareHits();
});
document.addEventListener('change',async event=>{
  const field = event.target;
  if (field.id==='quick-price' || field.id==='quick-range') {
    if (field.value) filters[field.name] = field.value;
    else delete filters[field.name];
    if (!filters.price && !filters.priceMin) delete filters.estimate;
    filterDraft = null;
    suggesting = false;
    count = pageSize;
    showResults();
    trackingSearch = true;
    flushSearchProgress();
    return;
  }
  if (field.id==='compare-fact') {
    const cars = carsFor(compareIds());
    const fact = comparisonFacts(cars,new Map(cars.map(car=>[car.id,priceFor(car)]))).find(item=>item.label===field.value);
    if (fact) {
      current().factLabel = fact.label;
      $('difference-chart').innerHTML = differenceChart(fact);
    }
    return;
  }
  if (field.form?.id==='filter-form') {
    updateFilterPreview(field);
    rememberFilterDraft(field.form);
  } else if (field.matches('.search-display select')) {
    filters[field.name]=field.value;
    if (field.name==='show') {
      if (filterDraft) filterDraft.values.show = field.value;
      count = pageSize;
    }
    showResults();
    trackingSearch = true;
    flushSearchProgress();
  } else if (field.id === 'only-differences') {
    current().differences = field.checked;
    const cars=carsFor(compareIds());
    $('compare-numbers').innerHTML = comparisonNumbers(cars);
    $('compare-technical').innerHTML = comparisonNumbers(cars,true);
  } else if (field.id === 'backup-private') {
    current().backupPrivate = field.checked;
  } else if (field.id === 'backup-file') {
    const file = field.files[0];
    field.value = '';
    if (!file) return;
    if (file.size > backupLimit) { toast('Filen er større enn 1 MB.'); return; }
    try { importBackup(await file.text()); }
    catch { toast('Kunne ikke åpne filen.'); }
  } else if (field.form?.id === 'cost-form' && field.name === 'offerId') {
    markCostDraftEdited();
    switchCostLoan(field.closest('[data-cost-id]'),field.value);
    showCost(false,true);
    captureCostDraft();
  } else if (field.form?.id === 'cost-form' && field.name === 'quoteId') {
    const button = field.closest('[data-cost-id]').querySelector('[data-do="use-quote"]');
    const quote = field.value ? quoteFor(button.dataset.id,field.value) : null;
    button.textContent = quote ? 'Bruk eget tilbud · '+nok(quoteTotal(quote)) : 'Bruk valgt tilbud';
  } else if (field.form?.id === 'quote-form' && field.name === 'tires') {
    $('tire-price').hidden = field.value !== 'extra';
    field.form.elements.tiresPrice.disabled = field.value !== 'extra';
    updateQuotePreview(field.form);
  }
});
document.addEventListener('invalid',event=> {
  if (['cost-form','quote-form'].includes(event.target.form?.id) && event.target.closest('details')) {
    event.target.closest('details').open = true;
  }
},true);
document.addEventListener('focusin',event=>requestAnimationFrame(()=>{
  if (document.activeElement === event.target) revealFocus(event.target);
}));
window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(()=>{
  if (document.activeElement) revealFocus(document.activeElement);
}));
$('sheet').addEventListener('close',()=>{
  if ($('sheet').open) return;
  if (filterDraft && $('filter-form')) rememberFilterDraft($('filter-form'));
  reflowSearchLayout();
  restoreFocus(sheetReturn);
  sheetReturn = null;
});
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'search-form') {
    suggesting = false;
    showResults();
    flushSearchProgress();
    $('result-count').focus();
    return;
  }
  const data = new FormData(form);
  if (form.id === 'home-search') {
    current().query = String(data.get('q')).trim().slice(0,160);
    startSearch({q:current().query});
  } else if (form.id === 'filter-form') {
    if ($('apply-filters').disabled) return;
    filters = filterValues(form);
    filterDraft = null;
    count = pageSize;
    $('sheet').close();
    showResults();
    trackingSearch = true;
    flushSearchProgress();
    $('filter-toggle')?.focus({preventScroll:true});
  } else if (form.id === 'buyer-form') {
    const values = Object.fromEntries(data);
    if (!buyerRangeConflict(values)) showBuyerMatches(values);
  } else if (form.id === 'drive-form') {
    if (!saveDrive(true)) return;
    back();
    toast('Prøvekjøring lagret');
  } else if (form.id === 'summary-form') {
    share(form.elements.summary.value);
  } else if (form.id === 'report-form') {
    const subject = form.dataset.subject;
    const body = String(data.get('message')).trim();
    if (!body) return;
    if (!native('report-email',JSON.stringify({subject,body}))) {
      location.href = 'mailto:hei@enkelflyt.no?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
    }
  } else if (form.id === 'hunt-form') {
    switchHunt(String(data.get('name') ?? '').trim(),form.dataset.archive);
  } else if (form.id === 'quote-form') {
    const {id,quote:quoteId} = form.dataset;
    const quote = quoteFromForm(form,quoteId || newId('tilbud'));
    if (!quote) return;
    const previous = journey.quotes[id] ?? [];
    const existing = previous.find(item=>item.id===quoteId);
    if (!existing && previous.length >= quoteLimit) return;
    journey.quotes[id] = existing ? previous.map(item=>item.id===quote.id ? quote : item) : [...previous,quote];
    if (existing && existing.until!==quote.until) {
      const key = 'quote.'+id+'.'+quote.id;
      delete journey.reminders[key];
      native('cancel-reminder',key);
    }
    if (!journey.favorites.includes(id)) journey.favorites.push(id);
    recordPrices();
    if (!save()) return;
    sheetReturn = null;
    $('sheet').close();
    render({keepScroll:true,focus:false});
    const target = current().type==='saved' ? '[data-do="quotes"][data-id="'+id+'"]' :
      '[data-do="edit-quote"][data-quote="'+quote.id+'"]';
    const button = $('screen').querySelector(target);
    button?.focus({preventScroll:true});
    if (button) revealFocus(button);
    toast('Tilbudet er lagret');
  } else if (form.id === 'reminder-form') {
    const {id,key} = form.dataset;
    const at = new Date(String(data.get('when'))).getTime();
    if (!Number.isFinite(at) || at <= Date.now()) { toast('Velg et tidspunkt frem i tid.'); return; }
    const forQuote = key.startsWith('quote.');
    const quote = forQuote ? journey.quotes[id]?.find(item=>key==='quote.'+id+'.'+item.id) : null;
    if (quote?.until && at>=new Date(quote.until+'T23:59:59').getTime()) {
      toast('Velg et tidspunkt før tilbudet utløper.');
      return;
    }
    if (!sendReminder(id,key,at)) {
      toast('Påminnelser er tilgjengelige i mobilappen.');
      return;
    }
    form.querySelector('button[type="submit"]').disabled = true;
  } else if (form.id === 'cost-form') {
    if (!showCost(true)) return;
    const key = draftKey();
    const remaining = current().draft?.missing ?
      remainingCostDraft(readCostDraft() ?? costDrafts.get(key),key,current().ids) : null;
    $('cost-editor').open = false;
    if (remaining) costDrafts.set(key,remaining);
    else costDrafts.delete(key);
    persistDrafts();
    current().costDrafted = false;
    $('cost-result').focus();
  } else if (form.id === 'garage-form') {
    journey.garage = {length:form.elements.namedItem('length').valueAsNumber || null,
      width:form.elements.namedItem('width').valueAsNumber || null};
    save();
    showGarage();
  }
});
function sendReminder(id,key,at) {
  const car = byId.get(id);
  const forQuote = key.startsWith('quote.');
  const title = (forQuote ? 'Tilbudsfrist' : 'Prøvekjøring')+' · '+(car ? carTitle(car)+' '+car.trim : id);
  return native('schedule-reminder',JSON.stringify({key,at,car:id,title,route:(forQuote?'quotes:':'drive:')+id}));
}
globalThis.bilGuideBack = back;
globalThis.bilGuideRoute = launchRoute;
globalThis.bilGuideMessage = toast;
globalThis.bilGuideBackup = importBackup;
globalThis.bilGuideTextSize = raw => {
  const scale = Number(raw);
  if (!(scale>=50 && scale<=400)) return;
  document.documentElement.style.setProperty('--text-size',scale+'%');
  document.documentElement.dataset.largeText = String(scale>=140);
  const layoutScale = Math.max(100,scale);
  if (layoutScale===searchLayoutScale) return;
  searchLayoutScale = layoutScale;
  wideSearch.removeEventListener('change',reflowSearchLayout);
  wideSearch = matchMedia(`(min-width: ${splitSearchWidth*layoutScale/100}rem)`);
  wideSearch.addEventListener('change',reflowSearchLayout);
  reflowSearchLayout();
};
globalThis.bilGuideReminder = raw => {
  let result;
  try { result = JSON.parse(raw); } catch { return; }
  const form = $('reminder-form');
  if (form) form.querySelector('button[type="submit"]').disabled = false;
  if (result.error) { toast(result.error); return; }
  journey.reminders[result.key] = {car:result.car,at:result.at};
  if (!journey.favorites.includes(result.car)) journey.favorites.push(result.car);
  recordPrices();
  save();
  if (form?.dataset.key===result.key) {
    $('sheet').close();
    render({keepScroll:true});
  }
  toast('Påminnelsen er satt');
};
globalThis.bilGuideStart = (raw, storedDrafts) => {
  if (initialized) return;
  try { journey = normalizeJourney(typeof raw === 'string' ? JSON.parse(raw) : raw); }
  catch { journey = normalizeJourney(null); }
  const savedLayout = getStorage('bilkjopsguide.result-layout.v1');
  if (savedLayout==='list' || savedLayout==='grid') searchLayout = savedLayout;
  const cached = getStorage(catalogKey);
  if (build.origin && validCatalog(cached)) {
    publishedIds = new Set(cached.cars.map(car => car.id));
    if (newerCatalog(cached,catalog)) installCatalog(cached,'cache');
  }
  const nativeDrafts = storedDrafts || globalThis.BilGuideNative?.readCostDrafts?.();
  let drafts = getStorage(draftStorageKey);
  if (nativeDrafts) {
    try { drafts = JSON.parse(nativeDrafts); } catch { /* Keep the previous local selection. */ }
  }
  for (const entry of normalizeDrafts(drafts)) costDrafts.set(...entry);
  if (recordPrices()) save();
  initialized = true;
  if (queuedRoute) launchRoute(queuedRoute);
  else render({focus:false});
  refresh();
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (noteTimer) saveDrive();
    if (current().type==='cost') captureCostDraft();
    flushSearchProgress(false);
  } else if (initialized) refresh();
});
window.addEventListener('pagehide',()=>flushSearchProgress(false));
window.addEventListener('online',()=>{
  if (initialized && catalogCheck==='offline') refresh(true);
});
window.addEventListener('scroll',()=>{
  if (trackingSearch) queueSearchProgress();
},{passive:true});
document.addEventListener('scroll',event=>{
  if (trackingSearch && event.target.id==='search-pane') queueSearchProgress();
},{capture:true,passive:true});
wideSearch.addEventListener('change',reflowSearchLayout);
trackBarHeight('top','--top-height');
trackBarHeight('nav','--nav-height');
if (!native('ready')) globalThis.bilGuideStart(getStorage(preferenceKey));
