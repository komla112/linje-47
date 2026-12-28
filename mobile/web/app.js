import { carTitle, carHref, carOffers, catalogFilters, catalogHighlights, comparisonFacts, dateLabel, decimal, garageClearance, marketPrice, measure, nok, pct, priceEvidence, priceProvenance, priceStatus, unique } from '../../public/core.js';
import { buyerCriteria, buyerMatches, ownershipCost } from '../../public/purchase.js';
import { differentWinterConditions, winterResult, winterTestFor } from '../../public/winter.js';
import { catalogHighlightFor } from '../../public/specs.js';
import { activeQuote, checklist, costSettingsFields, httpsUrl, mobileResults, modelSuggestions, modelVariants, nearbyFilters,
  normalizeJourney, priceWatch, quoteTotal, sharedRoute, validCatalog } from './logic.js';
import { newerCatalog } from '../../public/catalog-version.js';
import { backupLimit, createBackup, downloadBackup, mergeBackup, parseBackup, quoteLimit, savedId, savedNote, savedQuote } from '../../public/journey-backup.js';
import { campaignOffers, defaultCostSettings, ownershipInputs, ownershipPriceInfo, ownershipScenarios } from './ownership.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[character]);
const icons = {
  logo:'<path d="M4 19 9.75 5h1.5L7.5 19H4zm16 0L14.25 5h-1.5L16.5 19H20z" fill="currentColor" stroke="none"/><path d="M12 9v2m0 3v3" stroke-width="1.35"/>',
  home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
  search:'<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  compare:'<path d="M6 4v16m6-16v16m6-16v16M3 8h6m0 8h6m0-5h6"/>',
  heart:'<path d="M20.8 8.8c0 4.2-8.8 9.7-8.8 9.7S3.2 13 3.2 8.8a4.5 4.5 0 0 1 8.8-1.4 4.5 4.5 0 0 1 8.8 1.4Z"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H5m6 6-6-6 6-6"/>',
  settings:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  close:'<path d="m6 6 12 12m0-12L6 18"/>',
  car:'<path d="m4 12 2-6h12l2 6m-16 0h16l1 2v4H3v-4zm2 6v2m12-2v2M6 15h2m8 0h2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h3"/>',
  share:'<path d="M12 15V3m-4 4 4-4 4 4M5 12v8h14v-8"/>',
  bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',
  snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',
  tow:'<path d="M3 7h11l4 7h3M3 7v7h4m5 0h5"/><circle cx="9.5" cy="15.5" r="2.5"/>',
  filter:'<path d="M4 7h16M4 17h16"/><circle cx="8" cy="7" r="2" fill="var(--paper)"/><circle cx="16" cy="17" r="2" fill="var(--paper)"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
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
const firstFilters = {q:'',availability:'I salg',sort:'featured'};
const pageSize = 18;
const tabStacks = new Map(tabs.map(([id])=>[id,[{type:id}]]));
const costDrafts = new Map();
const wideSearch = matchMedia('(min-width: 56rem)');
let searchPaneScroll = 0;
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
let noteTimer;
let refreshRunning = false;
let checkedAt = 0;
let queuedRoute;
let initialized = false;
let searchFrame;
let costFrame;
let sheetReturn;

function installCatalog(data) {
  catalog = data;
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
function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 3300);
}
function clearToast() {
  clearTimeout(toastTimer);
  $('toast').classList.remove('visible');
  $('toast').textContent = '';
}
function current() { return stack.at(-1); }
function carsFor(ids) { return ids.map(id => byId.get(id)).filter(Boolean); }
function photo(car) {
  return imagePaths.has(car.image)
    ? '<img src=".' + esc(car.image) + '" alt="" loading="lazy" decoding="async">'
    : '<div class="placeholder">' + icon('car') + '</div>';
}
function priceFor(car) { return marketPrice(car, catalog.offers); }
function priceText(car) { const {value} = priceFor(car); return value == null ? 'Pris avventes' : nok(value); }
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
const fieldSpecs = [
  ['WLTP-rekkevidde', 'range', 'km'], ['Lading 10–80 %', 'chargeMinutes', 'min'],
  ['Bagasjerom', 'boot', 'l'], ['Tilhengervekt med brems', 'tow', 'kg'], ['Seter', 'seats', ''],
  ['Drivhjul', 'drive', null], ['Lengde', 'lengthMm', 'mm'], ['Karosseribredde', 'widthMm', 'mm'], ['Bredde med speil', 'mirrorWidthMm', 'mm']
];
const displaySpec = (car, field, unit) => car[field] == null ? '–' :
  field === 'drive' ? car.drive : unit ? measure(car[field], unit) : decimal(car[field]);

function carCard(car, extra = '') {
  const saved = journey.favorites.includes(car.id);
  const selected = journey.compare.includes(car.id);
  const id = 'data-id="' + esc(car.id) + '"';
  const model = carTitle(car);
  const facts = [['range', 'km WLTP'], ['boot', 'l bagasje'], ['tow', 'kg henger']].filter(([key]) => car[key] != null);
  const price = priceFor(car);
  return '<article class="car-card"><div class="car-image">' +
    '<button class="photo-button" data-do="detail" ' + id + ' aria-label="Se ' + esc(model + ' ' + car.trim) + '">' + photo(car) + '</button>' +
    glyphButton((saved ? 'Fjern ' : 'Lagre ') + model, 'favorite', 'heart', id + ' aria-pressed="' + saved + '"') + '</div>' +
    '<div class="car-content"><div class="car-line"><h3>' + labelButton(model, 'detail', 'text-link', id) + '</h3></div>' +
    '<p class="muted trim">' + esc(car.trim) + ' · ' + esc(car.fuel) + '</p>' +
    '<p class="car-price">' + esc(priceText(car)) + '</p>' +
    '<p class="muted small">' + esc(extra || (car.availability === 'Kommende' ? 'Kommende modell' : priceStatus(price))) + '</p>' +
    '<div class="facts">' + facts.map(([key, unit]) => '<span data-spec="' + key + '">' + esc(measure(car[key], unit)) + '</span>').join('') + '</div>' +
    labelButton(selected ? 'Lagt til' : 'Sammenlign', 'compare-toggle', 'card-action', id + ' aria-label="' +
      esc((selected ? 'Fjern fra sammenligning: ' : 'Sammenlign ') + model) + '" aria-pressed="' + selected + '"', selected ? 'check' : 'compare') +
    '</div></article>';
}

function compactCar(car, extra = '', highlightKey = '') {
  const id = 'data-id="' + esc(car.id) + '"';
  const title = carTitle(car);
  const saved = journey.favorites.includes(car.id);
  const picked = journey.compare.includes(car.id);
  const keyFacts = [car.range && measure(car.range,'km WLTP'),car.boot && measure(car.boot,'l bagasje')].filter(Boolean);
  const highlight = catalogHighlightFor(car,highlightKey,priceFor(car));
  return '<article class="compact-car"><button type="button" class="compact-main" data-do="detail" ' + id +
    (current().type==='detail' && current().id===car.id ? ' aria-current="true"' : '') +
    ' aria-label="' + esc(title + ' · ' + car.trim) + '"><span class="compact-photo">' + photo(car) +
    '</span><span class="compact-copy"><strong>' + esc(title) + '</strong><small>' + esc(car.trim) +
    '</small><b>' + esc(priceText(car)) + '</b><small>' + esc(priceStatus(priceFor(car))) + '</small>' +
    (highlight ? '<span class="compact-highlight"><small>' + esc(highlight.label) + '</small><strong>' + esc(highlight.value) +
      '</strong>' + (highlight.note ? '<small>' + esc(highlight.note) + '</small>' : '') + '</span>' :
      keyFacts.length ? '<small class="compact-facts">' + esc(keyFacts.join(' · ')) + '</small>' : '') +
    '</span></button><div class="compact-actions">' +
    glyphButton((saved ? 'Fjern fra lagrede biler: ' : 'Lagre ') + title + ' · ' + car.trim,'favorite','heart',id + ' aria-pressed="' + saved + '"') +
    glyphButton((picked ? 'Fjern fra sammenligning: ' : 'Sammenlign ') + title + ' · ' + car.trim,
      'compare-toggle',picked ? 'check' : 'compare',id + ' aria-pressed="' + picked + '"') + '</div>' +
    (extra ? '<div class="compact-extra">' + extra + '</div>' : '') + '</article>';
}

function home() {
  const shortcuts = [
    ['budget','Inntil 350 000 kr','wallet'], ['family','Familiebiler','car'],
    ['range','Lang rekkevidde','bolt'], ['tow','Med tilhenger','tow']
  ];
  const picks = mobileResults(catalog, {verified:'1', availability:'I salg'}).cars.slice(0, 6);
  const savedCars = carsFor(journey.favorites);
  const comparisonCars = carsFor(journey.compare);
  const draft = latestDraft();
  const resume = comparisonCars.length
    ? {destination:'compare',label:'Fortsett sammenligningen',text:comparisonCars.map(carTitle).join(' · '),symbol:'compare'}
    : journey.searches.length
      ? {destination:'search',label:'Fortsett et lagret søk',text:journey.searches[0].label,symbol:'search'}
      : savedCars.length
        ? {destination:'saved',label:'Fortsett biljakten',text:carTitle(savedCars.at(-1)),symbol:'heart'} : null;
  return '<section class="hero"><div class="hero-copy"><h1>Finn bilen som passer deg<span>.</span></h1>' +
    '<form class="hero-search" id="home-search" role="search"><label>' + icon('search') +
    '<input type="search" name="q" maxlength="160" placeholder="Merke eller modell" aria-label="Søk etter merke eller modell" autocomplete="off"></label>' +
    '<button type="submit" class="hero-submit" aria-label="Finn bil">' + icon('arrow') + '</button></form></div></section>' +
    '<section class="section start-options" aria-label="Start eller fortsett biljakten">' +
    (draft ? '<button type="button" class="chooser resume-choice" data-do="resume-draft"><span class="chooser-icon">' +
      icon('wallet') + '</span><span><strong>Fortsett kladd</strong><small>' + esc(draft.title) + '</small></span>' +
      icon('chevron') + '</button>' : resume ? '<button type="button" class="chooser resume-choice" data-do="' +
      (resume.destination === 'search' ? 'open-search' : 'open-tab-root') + '" data-id="' +
      (resume.destination === 'search' ? '0' : resume.destination) + '"><span class="chooser-icon">' +
      icon(resume.symbol) + '</span><span><strong>' + resume.label + '</strong><small>' +
      esc(resume.text) + '</small></span>' + icon('chevron') + '</button>' : '') +
    '<button class="chooser" type="button" data-do="buyer"><span class="chooser-icon">' + icon('filter') + '</span>' +
    '<span><strong>Bilvelger</strong><small>Få forslag ut fra budsjett og behov.</small></span>' + icon('chevron') + '</button></section>' +
    '<section class="section quick"><h2>Hva trenger du?</h2><div class="quick-grid">' +
    shortcuts.map(([key, label, symbol]) => '<button class="quick-button" type="button" data-do="preset" data-id="' + key +
      '"><span class="quick-icon">' + icon(symbol) + '</span><span>' + esc(label) + '</span></button>').join('') +
    '</div></section>' +
    (picks.length ? '<section class="section"><div class="section-head"><h2>Biler med sjekket pris</h2>' +
      labelButton('Se alle','preset','quiet','data-id="verified"','arrow') +
      '</div><div class="car-grid">' + picks.map(car => carCard(car)).join('') + '</div></section>' : '');
}

function searchPage() {
  return '<section class="section page-head search-head"><h1>Finn bil</h1><form id="search-form" class="search-form" role="search">' +
    '<label class="search-input">' + icon('search') + '<input id="query" type="search" name="q" maxlength="160" value="' + esc(filters.q) +
    '" placeholder="Merke eller modell" aria-label="Søk etter merke eller modell" aria-controls="search-suggestions" autocomplete="off"></label>' +
    labelButton('Filtre','filters','filter-button','id="filter-toggle" aria-haspopup="dialog"','filter') +
    '</form><div id="search-suggestions" class="search-suggestions" hidden></div>' +
    '<div class="pills" id="filter-pills"></div></section>' +
    '<section class="section results" id="results" aria-label="Søkeresultater">' +
    '<p class="result-count" id="result-count" tabindex="-1" role="status"></p><div class="search-highlight">' +
    select('highlight','Fremhev på bilkort',[['','Standard'],...Object.entries(catalogHighlights)],filters.highlight || '') +
    '</div><div id="result-cards"></div></section>';
}

const showLabels = {models:'Én per modell',variants:'Alle varianter'};
const sortLabels = {featured:'Anbefalt',price:'Laveste pris','price-desc':'Høyeste pris',range:'Lengst rekkevidde',name:'Alfabetisk'};
const resultLabel = output => output.cars.length + ' ' + (output.byModel
  ? output.cars.length === 1 ? 'modell' : 'modeller' : output.cars.length === 1 ? 'variant' : 'varianter');

function searchSuggestions(output) {
  const container = $('search-suggestions');
  const show = filters.q.trim().length >= 2 && (suggesting || !output.cars.length);
  const {q,...options} = filters;
  const key = JSON.stringify(options);
  if (show && matchingSuggestions?.key !== key) {
    matchingSuggestions = {key,cars:mobileResults(catalog,{...options,show:'models'}).cars};
  }
  const models = show ? modelSuggestions(matchingSuggestions.cars,q,!output.cars.length) : [];
  container.hidden = models.length === 0;
  container.innerHTML = models.length ? '<p class="muted small">' + (output.cars.length ? 'Forslag' : 'Mente du?') + '</p><ul>' +
    models.map(name=>'<li>' + labelButton(name,'suggestion','suggestion','data-id="' + esc(name) + '"','search') + '</li>').join('') +
    '</ul>' : '';
}

function searchQuery() {
  const query = new URLSearchParams(catalogFilters(filters));
  query.sort();
  return query.toString();
}

function showResults() {
  cancelAnimationFrame(searchFrame);
  if (!$('results')) return;
  const output = mobileResults(catalog, filters);
  const chips = [
    ['price', filters.price && 'Inntil ' + nok(Number(filters.price))], ['fuel', filters.fuel],
    ['range', filters.range && measure(Number(filters.range), 'km WLTP') + ' eller mer'],
    ['boot', filters.boot && measure(Number(filters.boot), 'l bagasje') + ' eller mer'],
    ['tow', filters.tow && measure(Number(filters.tow), 'kg henger') + ' eller mer'],
    ['brand',filters.brand],['body',filters.body],['seats',filters.seats && filters.seats + ' seter eller mer'],
    ['offer',filters.offer && 'Kampanje'],['rate',filters.rate && 'Kampanjerente'],['china',filters.china && 'Kinesiske elbilmerker'],
    ['show',showLabels[filters.show]],['drive',filters.drive],['verified',filters.verified && 'Sjekket pris'],
    ['sort',filters.sort !== firstFilters.sort && sortLabels[filters.sort]],
    ['estimate',filters.price && filters.estimate && 'Med prisanslag'],
    ['availability', filters.availability !== firstFilters.availability && (filters.availability || 'Alle salgsstatuser')]
  ];
  const applied = chips.filter(([, value]) => value);
  $('filter-toggle').innerHTML = icon('filter') + 'Filtre' + (applied.length ? '<b>' + applied.length + '</b>' : '');
  const alreadySaved = journey.searches.some(item=>item.query===searchQuery());
  $('filter-pills').innerHTML = applied.map(([key, value]) =>
    labelButton(value + ' ×','remove-filter','pill active','data-id="' + key + '" aria-label="Fjern filter ' + esc(value) + '"')).join('') +
    (filters.q.trim() || applied.length || filters.highlight ?
      labelButton(alreadySaved ? 'Søk lagret' : 'Lagre søk','save-search','pill','aria-pressed="' + alreadySaved + '"',alreadySaved ? 'check' : 'heart') : '');
  searchSuggestions(output);
  $('result-count').textContent = resultLabel(output) + (filters.availability === firstFilters.availability ? ' i salg' : '');
  document.querySelector('.search-highlight select').value=filters.highlight || '';
  $('result-cards').innerHTML = (filters.price && !filters.estimate ? '<p class="muted small price-filter-note">Viser priser sjekket de siste 30 dagene.</p>' : '') +
    (output.cars.length ? '<div class="compact-list">' + output.cars.slice(0,count).map(car=>compactCar(car,'',filters.highlight)).join('') + '</div>' +
      (output.cars.length > count ? labelButton('Vis flere','more','btn outline wide') : '') :
    closestResults(output));
}

function closestResults(output) {
  const labels = {brand:'merke',body:'karosseri',fuel:'drivstoff',drive:'drivhjul',availability:'salgsstatus',
    verified:'sjekket pris',offer:'kampanje',rate:'kampanjerente',china:'kinesiske elbilmerker'};
  const units = {range:'km WLTP',boot:'l bagasje',tow:'kg henger',seats:'seter'};
  const options = nearbyFilters(catalog,filters);
  return empty('Ingen biler passer søket','Prøv et annet navn eller juster filtrene.','Åpne filtre','filters','search') +
    (options.length ? '<section class="panel closest-results"><h2>Nærmeste treff</h2>' + options.map(({key,value,count})=>{
      const label = !value ? 'Fjern kravet til ' + labels[key] : key==='price' ? 'Øk budsjettet til ' + nok(Number(value)) :
        'Tillat fra ' + measure(Number(value),units[key]);
      return '<button type="button" class="chooser" data-do="relax-filter" data-id="' + key + '" data-value="' +
        esc(value) + '"><span><strong>' + esc(label) + '</strong><small>' + count + ' ' +
        (output.byModel ? count===1 ? 'modell' : 'modeller' : count===1 ? 'variant' : 'varianter') +
        '</small></span>' + icon('chevron') + '</button>';
    }).join('') + '</section>' : '');
}
function empty(title, body, button, action, symbol) {
  return '<div class="empty"><span class="empty-icon">' + icon(symbol) + '</span><h2>' + esc(title) + '</h2><p>' + esc(body) +
    '</p>' + labelButton(button, action, 'btn primary') + '</div>';
}

const buyerMissing = {price:'Pris må bekreftes',range:'Rekkevidde mangler',boot:'Bagasjeromsmål mangler',
  tow:'Tilhengervekt mangler',seats:'Antall seter mangler',availability:'Tilgjengelighet må avklares'};

function buyerReasons(item,needs) {
  const {car,missing} = item;
  const evidence = priceFor(car);
  const strengths = {
    price:evidence.verified && evidence.value != null ? needs.price ? 'Innenfor budsjettet' : nok(evidence.value)+' · sjekket pris' : '',
    range:!missing.includes('range') && car.range ? measure(car.range,'km WLTP') : '',
    space:!missing.includes('boot') && car.boot ? measure(car.boot,'l bagasje') : '',
    towing:!missing.includes('tow') && car.tow ? measure(car.tow,'kg hengervekt') : ''
  };
  const reason = strengths[needs.priority] || (needs.awd ? 'Firehjulstrekk' : '') ||
    (needs.seats && !missing.includes('seats') ? car.seats + ' seter' : '') ||
    Object.values(strengths).find(Boolean);
  return (reason ? '<p class="match-strength">' + icon('check') + esc(reason) + '</p>' : '') +
    (missing.length ? '<p class="match-review">' + esc(missing.map(key=>buyerMissing[key]).join(' · ')) + '</p>' : '');
}

function buyer() {
  const needs = journey.criteria;
  const view = current();
  const groups = view.matched ? buyerMatches(catalog, needs) : null;
  const limit = view.buyerLimit ?? 6;
  const extra = ['fuel','range','boot','tow','seats','awd','verified'].filter(key=>needs[key]).length;
  const results = (items,title,emptyMessage='') => '<h2>' + esc(title) + '</h2>' + (items.length ?
    '<div class="compact-list">' + items.slice(0,limit).map(item=>compactCar(item.car,buyerReasons(item,needs))).join('') + '</div>' :
    '<p class="muted">' + esc(emptyMessage) + '</p>');
  return '<section class="section page-head"><h1>Bilvelger</h1><p>Hva er viktigst for deg?</p></section>' +
    '<section class="section"><form id="buyer-form" class="panel form-grid">' +
    numberField('price','Budsjett (kr)',needs.price,'min="1" max="25000000" placeholder="Valgfritt"') +
    select('priority','Viktigst for deg',[['price','Lav pris'],['range','Lang rekkevidde'],['space','Stort bagasjerom'],['towing','Høy tilhengervekt']],needs.priority) +
    '<details class="full form-details"><summary>Flere krav' + (extra ? ' · '+extra+' valgt' : '') + '</summary><div class="form-grid">' +
    select('fuel','Drivstoff',[['','Alle'],...unique(catalog.cars.map(car => car.fuel)).map(fuel => [fuel,fuel])],needs.fuel) +
    numberField('range','Minste rekkevidde (km WLTP)',needs.range,'min="1" max="1500"') +
    numberField('boot','Minste bagasjerom (l)',needs.boot,'min="1" max="5000"') +
    numberField('tow','Minste tilhengervekt (kg)',needs.tow,'min="1" max="5000"') +
    numberField('seats','Minste antall seter',needs.seats,'min="1" max="12"') +
    '<label class="check"><input type="checkbox" name="awd" value="1"' + (needs.awd ? ' checked' : '') + '> Firehjulstrekk</label>' +
    '<label class="check full"><input type="checkbox" name="verified" value="1"' + (needs.verified ? ' checked' : '') + '> Kun sjekkede priser</label></div></details>' +
    '<button type="submit" class="btn primary full">Vis forslag</button></form></section>' +
    (groups ? '<section class="section stack" id="matches" tabindex="-1">' +
      results(groups.confirmed,groups.confirmed.length === 1 ? '1 modell passer kravene' :
        groups.confirmed.length + ' modeller passer kravene','Juster et krav eller se alternativene som må avklares.') +
      (groups.uncertain.length ? results(groups.uncertain,'Må avklares · '+groups.uncertain.length) : '') +
      (groups.confirmed.length > limit || groups.uncertain.length > limit ? labelButton('Vis flere forslag','more','btn outline wide') : '') +
      '</section>' : '');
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
  return '<section class="detail-head section"><div class="detail-image">' + photo(car) + '</div><div class="detail-copy">' +
    '<div class="detail-title"><div><p class="muted">' + esc(car.fuel + ' · ' + car.body) + '</p><h1>' + esc(carTitle(car)) + '</h1></div>' +
    '<div class="detail-icons">' + glyphButton((saved ? 'Fjern fra lagrede biler: ' : 'Lagre ') + carTitle(car),'favorite','heart',
      id+' aria-pressed="'+saved+'"') + glyphButton('Del bil','share-car','share',id) + '</div></div>' +
    (variants.length > 1 ? '<button type="button" class="variant-select" data-do="variants" ' + id +
      ' aria-haspopup="dialog" aria-label="Bytt variant, valgt ' + esc(car.trim) + '"><span><small>Valgt variant</small><strong>' +
      esc(car.trim) + '</strong></span><span class="variant-count">' + variants.length + ' valg</span>' + icon('chevron') + '</button>' :
      '<p class="variant">' + esc(car.trim) + '</p>') +
    '<p class="detail-price">' + esc(priceText(car)) + '</p><p class="muted small">' + esc(priceProvenance(price)) + '</p>' +
    '<div class="detail-actions">' + labelButton(added ? 'I sammenligning' : 'Sammenlign bil','compare-toggle','btn primary wide',
      id + ' aria-pressed="' + added + '"',added ? 'check' : 'compare') + '</div>' +
    '<div class="detail-next">' + labelButton('Eierkostnad','cost','btn outline',id,'wallet') +
    labelButton('Prøvekjøring','drive','btn outline',id,'calendar') + '</div>' +
    '<details class="price-source-details"><summary>Pris og vilkår</summary>' +
    (car.deliveryContext ? '<p class="muted small">' + esc(car.deliveryContext) + '</p>' : '') +
    link('Kilde for pris',price.source) + '</details></div></section>' +
    '<section class="section"><h2>Spesifikasjoner</h2><p class="muted">Oppgitte tall for ' + esc(car.trim) + '.</p><dl class="specs">' + fieldSpecs.map(([label, key, unit]) =>
      '<div><dt>' + label + '</dt><dd>' + esc(displaySpec(car,key,unit)) + '</dd></div>').join('') + '</dl>' +
    link('Teknisk kilde',car.specSource || car.maker) + link('Kilde for mål',car.dimensionsSource) +
    link('Kilde for ladetid',car.chargeTimeSource) + '</section>' +
    (car.equipment?.length ? '<section class="section"><details class="panel"><summary>Utstyr for denne varianten</summary><dl class="specs">' +
      car.equipment.map(item=>'<div><dt>' + esc(item.label) + '</dt><dd>' +
        esc(item.status === 'standard' ? 'Standard' : item.status === 'extra' ? (item.price == null ? 'Tilvalg' : nok(item.price)) :
          item.status === 'unavailable' ? 'Utilgjengelig' : 'Avklar med forhandler') + '</dd></div>').join('') +
      '</dl>' + link('Kilde for utstyr',car.equipmentSource) + '</details></section>' : '') +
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
    '</dt><dd>' + esc(range) + '</dd></div><div><dt>Ladetid 10–80 %</dt><dd>' + esc(charge) + '</dd></div></dl>' +
    '<details><summary>Kilder og testforhold</summary><p>' + esc(test.variant) + '</p>' +
    (test.wltpKm ? '<p class="muted">Testbilens WLTP ' + esc(measure(test.wltpKm,'km')) + '</p>' : '') +
    [series.rangeWeather,series.rangeMethod,test.rangeNote,series.chargeWeather,series.chargeMethod].filter(Boolean)
      .map(text=>'<p class="muted">' + esc(text) + '</p>').join('') +
    link(series.label,test.source || series.resultsSource) +
    link('Metode for rekkevidde',series.rangeMethodSource) +
    link('Metode for ladetid',series.chargeMethodSource) +
    link('Mer om testbilen',test.rangeSource) + '</details>';
  return test.carId === car.id ? '<div class="panel winter-panel">' + results + '</div>' :
    '<details class="panel winter-panel"><summary>Se test av en annen utgave</summary>' + results + '</details>';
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

function showGarage() {
  const result = $('garage-result');
  if (!result) return;
  const {length,width} = journey.garage;
  if (!length && !width) { result.textContent='Skriv inn minst ett mål.'; return; }
  const space = value => value == null ? 'Mål mangler for varianten' :
    value < 0 ? measure(-value,'cm') + ' for lite' : value === 0 ? 'Ingen klaring' : measure(value,'cm') + ' fri klaring';
  result.innerHTML = carsFor($('garage-form').dataset.cars.split(',')).map(car=>{
    const clearance = garageClearance(car,{length,width});
    return '<div class="garage-result"><strong>' + esc(carTitle(car) + ' · ' + car.trim) + '</strong>' +
      (length ? '<p>Lengde: ' + esc(space(clearance.length)) + '</p>' : '') +
      (width ? '<p>Bredde: ' + esc(space(clearance.width)) + '</p>' : '') +
      link('Kilde for mål',car.dimensionsSource || car.specSource) + '</div>';
  }).join('');
}

function segmentBar(action, entries, active, label) {
  return '<div class="segmented" role="group" aria-label="' + esc(label) + '">' + entries.map(([id,title])=>
    labelButton(title,action,'segment','data-id="' + id + '" aria-pressed="' + (active===id) + '"')).join('') + '</div>';
}

const compareSections = [['numbers','Nøkkeltall'],['winter','Vintertest'],['garage','Garasjesjekk']];

function comparisonNumbers(cars, technical = false) {
  const dimensions = ['lengthMm','widthMm','mirrorWidthMm'];
  const rows = [
    ...(technical
      ? [['Priskilde',car=>priceProvenance(priceFor(car)),car=>'<small>'+esc(priceProvenance(priceFor(car)))+'</small>'+link('Priskilde',priceFor(car).source)]]
      : [['Kjøpspris',car=>priceFor(car).value,car=>'<strong>'+esc(priceText(car))+'</strong><small>'+esc(priceStatus(priceFor(car)))+'</small>']]),
    ...fieldSpecs.filter(([,key])=>dimensions.includes(key)===technical).map(([label,key,unit])=>[label,car=>car[key],
      car=>car[key]==null ? '<span class="muted">Mangler</span>' : '<strong>'+esc(displaySpec(car,key,unit))+'</strong>'])
  ];
  const visible = current().differences ? rows.filter(([,read])=>new Set(cars.map(car=>read(car)??null)).size > 1) : rows;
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
  return '<section class="section" aria-label="Nøkkeltall">' +
    (cars.length > 1 ? '<label class="check"><input id="only-differences" type="checkbox"' +
      (current().differences ? ' checked' : '') + '> Vis bare forskjeller</label>' : '') +
    '<div id="compare-numbers">' + comparisonNumbers(cars) + '</div>' +
    '<details id="compare-specs" class="panel specs-details"' + (current().specsOpen ? ' open' : '') +
    '><summary>Flere spesifikasjoner og priskilder</summary><div id="compare-technical">' +
    comparisonNumbers(cars,true) + '</div></details></section>';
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
  const head = '<section class="section page-head"><h1>' + (shared ? 'Delt sammenligning' : 'Sammenlign') +
    '</h1><p>' + ids.length + ' av 3 biler valgt</p></section>';
  if (!cars.length) return head + '<section class="section">' + missingItems +
    empty('Hvilke biler vurderer du?','Legg til opptil tre varianter for å se forskjellene.','Finn biler','find-more','compare') + '</section>';
  const prices = new Map(cars.map(car=>[car.id,priceFor(car)]));
  const facts = comparisonFacts(cars,prices).slice(0,3);
  const factsPanel = cars.length>1 ? '<section class="section compare-highlights" aria-labelledby="compare-highlights-title">' +
    '<h2 id="compare-highlights-title">Viktige forskjeller</h2>' + (facts.length ?
      '<dl>' + facts.map(({label,car,difference})=>'<div><dt>' + esc(label) + '</dt><dd><strong>' + esc(difference) +
        '</strong><span>' + esc(carTitle(car)+' · '+car.trim) + '</span></dd></div>').join('') + '</dl>' :
      '<p class="muted">Se tallene per bil. Flere opplysninger må være bekreftet før forskjeller kan vises.</p>') + '</section>' : '';
  return head + '<section class="section"><ul class="compare-picks">' + cars.map(car=>'<li><button class="pick-open" type="button" data-do="detail" data-id="' +
    esc(car.id) + '"><span class="pick-photo">' + photo(car) + '</span><span><strong>' + esc(carTitle(car)) +
    '</strong><small>' + esc(car.trim) + '</small></span></button>' +
    (shared ? '' : glyphButton('Fjern ' + carTitle(car)+' · '+car.trim,'compare-toggle','close','data-id="'+esc(car.id)+'"')) + '</li>').join('') +
    '</ul>' + missingItems + '<div class="compare-actions">' +
    labelButton(cars.length > 1 ? 'Sammenlign eierkostnad' : 'Beregn eierkostnad','cost','btn primary','','wallet') +
    (shared ? labelButton('Min sammenligning','leave-shared','btn outline') :
      ids.length < 3 ? labelButton('Legg til bil','find-more','btn outline','','car') : '') +
    glyphButton('Del sammenligning','share-compare','share') + '</div></section>' +
    factsPanel + '<section class="section compare-sections">' +
    segmentBar('compare-section',compareSections,current().compareSection ?? 'numbers','Sammenligning etter tema') + '</section>' +
    comparisonContent(cars);
}

function saved() {
  const cars = carsFor([...journey.favorites].reverse());
  const absent = [...new Set([...journey.favorites,...Object.keys(journey.notes)])].filter(id=>!byId.has(id));
  const otherNotes = carsFor(Object.keys(journey.notes).filter(id=>!journey.favorites.includes(id)));
  const section = current().savedSection ?? 'cars';
  const searches = journey.searches.length ? '<ul class="saved-searches">' +
    journey.searches.map((item,index)=>'<li>' + labelButton(item.label,'open-search','btn outline','data-id="' + index + '"','search') +
      glyphButton('Fjern søk ' + item.label,'remove-search','close','data-id="' + index + '"') + '</li>').join('') + '</ul>' :
    empty('Ingen lagrede søk','Lagre et søk for å åpne samme bilutvalg igjen.','Finn bil','find-more','search');
  const carList = (cars.length ? '<div class="compact-list">' + cars.map(car=>{
    const note = journey.notes[car.id];
    const offers = journey.quotes[car.id] ?? [];
    const hasDetails = Boolean(note?.text.trim() || note?.checks.length);
    const id = 'data-id="' + esc(car.id) + '"';
    return compactCar(car, watchSummary(car) +
      (offers.length ? labelButton(offers.length === 1 ? '1 tilbud' : offers.length + ' tilbud','quotes','btn outline',id,'wallet') : '') +
      labelButton(hasDetails ? 'Notater' : 'Prøvekjøring','drive','btn outline',id,'calendar'));
  }).join('') + '</div>' : empty('Ingen biler lagret ennå','Trykk på hjertet ved en bil for å finne den igjen her.','Finn bil','find-more','heart')) +
    (absent.length ? '<details><summary>Lagrede varianter ute av katalogen</summary>' +
      absent.map(id => '<p>' + esc(id.replaceAll('-',' ')) + '</p>' +
        labelButton('Åpne notater','drive','btn outline','data-id="' + esc(id) + '"','calendar')).join('') + '</details>' : '') +
    (otherNotes.length ? '<details><summary>Flere prøvekjøringsnotater</summary><div class="stack">' +
      otherNotes.map(car=>labelButton(carTitle(car)+' · '+car.trim,'drive','btn outline','data-id="'+esc(car.id)+'"')).join('') +
      '</div></details>' : '');
  return '<section class="section page-head saved-head"><h1>Lagret</h1>' +
    segmentBar('saved-section',[['cars','Biler ('+journey.favorites.length+')'],['searches','Søk ('+journey.searches.length+')']],section,'Lagret innhold') +
    '</section><section class="section saved-tools"><details class="panel backup-panel" id="backup-panel"><summary>Sikkerhetskopi</summary>' +
    '<p>Flytt lagrede biler, sammenligning og søk mellom nett og app.</p>' +
    '<label class="check"><input id="backup-private" type="checkbox"> Ta med prøvekjøring, notater og forhandlertilbud</label>' +
    '<div class="detail-actions">' + labelButton('Lagre fil','backup-export','btn outline') +
    labelButton('Importer fil','backup-import','btn outline') + '</div>' +
    '<input id="backup-file" type="file" accept=".json,application/json" hidden></details></section>' +
    '<section class="section saved-content" aria-label="' + (section==='searches' ? 'Lagrede søk' : 'Lagrede biler') + '">' +
    (section==='searches' ? searches : carList) + '</section>';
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
  return '<section class="section page-head"><h1>Prøvekjøring</h1><p>' + esc(title + (car ? ' · ' + car.trim : '')) + '</p></section>' +
    '<section class="section"><form id="drive-form" class="panel stack"><div class="section-head"><h2>Sjekkliste</h2><span class="progress-count" id="drive-progress">' +
    note.checks.length + ' av ' + checklist.length + '</span></div>' +
    checklist.map(([key,label]) => '<label class="check"><input type="checkbox" name="checks" value="' + key + '"' +
      (note.checks.includes(key) ? ' checked' : '') + '> ' + esc(label) + '</label>').join('') +
    '<label>Egne notater<textarea name="note" rows="5" maxlength="2000" placeholder="Hva la du merke til?">' + esc(note.text) + '</textarea></label>' +
    '<p class="muted small">Endringer lagres automatisk på enheten.</p><button type="submit" class="btn primary">Ferdig</button></form>' +
    labelButton('Forhandlertilbud','quotes','btn outline wide','data-id="' + esc(id) + '"','wallet') +
    reminderAction(id,'drive') + '</section>';
}

function quoteFor(id, quoteId) {
  const offers = (journey.quotes[id] ?? []).filter(quote=>activeQuote(quote));
  const quote = quoteId ? offers.find(item=>item.id===quoteId) : offers[0];
  return quote ? {...quote,price:quoteTotal(quote)} : null;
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

function quotePage(id,car) {
  const offers = journey.quotes[id] ?? [];
  return '<section class="section page-head"><h1>Forhandlertilbud</h1><p>' +
    esc(car ? carTitle(car)+' · '+car.trim : id.replaceAll('-',' ')) + '</p></section><section class="section stack">' +
    (offers.length ? '<div class="quote-grid">' + offers.map((quote,index)=>{
      const row = (label,value) => '<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>';
      const unknown = quote.tires==='unknown' || quote.tires==='extra' && quote.tiresPrice===null;
      return '<article class="panel quote-card"><div class="section-head"><h2>' + esc(quote.dealer || 'Tilbud '+(index+1)) +
        '</h2>' + glyphButton('Rediger ' + (quote.dealer || 'tilbud '+(index+1)),'edit-quote','filter',
          'data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"') + '</div><p class="quote-total">' + esc(nok(quoteTotal(quote))) +
        '</p><p class="muted small">' + (unknown ? 'Sum med kjente beløp' : 'Levert med valgte tillegg') + '</p><dl class="specs">' +
        row('Gebyrer i tillegg',quote.fees===null ? 'Ikke oppgitt' : nok(quote.fees)) +
        row('Vinterhjul',tiresLabels[quote.tires]+(quote.tiresPrice!==null ? ' · '+nok(quote.tiresPrice) : '')) +
        row('Gyldig til',quote.until ? dateLabel(quote.until)+(activeQuote(quote) ? '' : ' · utløpt') : 'Ikke oppgitt') +
        row('Levering',quote.delivery ? dateLabel(quote.delivery) : 'Ikke oppgitt') + '</dl>' +
        (quote.until && activeQuote(quote) ? reminderAction(id,'quote',quote) : '') + '</article>';
    }).join('') + '</div>' : '<p class="panel muted">Legg inn tilbudene dine for å se pris og vilkår samlet.</p>') +
    (offers.length < quoteLimit ? labelButton('Legg til tilbud','edit-quote','btn primary wide','data-id="'+esc(id)+'"') : '') +
    (car && offers.some(quote=>activeQuote(quote)) ? labelButton('Beregn eierkostnad','cost','btn outline wide','data-id="'+esc(id)+'"','wallet') : '') +
    '</section>';
}

function quoteEditor(id,quoteId) {
  const quote = (journey.quotes[id] ?? []).find(item=>item.id===quoteId) ?? {};
  openSheet(quote.id ? 'Rediger tilbud' : 'Legg til tilbud','<form id="quote-form" class="form-grid" data-id="'+esc(id)+
    '" data-quote="'+esc(quote.id ?? '')+'"><label class="full">Forhandler<input name="dealer" value="'+esc(quote.dealer)+
    '" maxlength="100" placeholder="Valgfritt"></label>' +
    '<div class="full">'+numberField('price','Kontantpris levert (kr)',quote.price,'required min="1" max="25000000" step="1"')+'</div>' +
    '<details class="full form-details"><summary>Gebyrer, vinterhjul og datoer</summary><div class="form-grid">' +
    numberField('fees','Gebyrer ut over prisen (kr)',quote.fees,'min="0" max="25000000" step="1" placeholder="Valgfritt"') +
    select('tires','Vinterhjul',[['unknown','Avklar senere'],['included','Inkludert'],['extra','Koster ekstra']],quote.tires) +
    '<div id="tire-price"'+(quote.tires==='extra' ? '' : ' hidden')+'>' +
    numberField('tiresPrice','Vinterhjul (kr)',quote.tiresPrice,'min="0" max="25000000" step="1"') + '</div>' +
    '<label>Gyldig til<input name="until" type="date" value="'+esc(quote.until)+'"></label>' +
    '<label>Leveringsdato<input name="delivery" type="date" value="'+esc(quote.delivery)+'"></label></div></details>' +
    '<button type="submit" class="btn primary full">Lagre tilbud</button>' +
    (quote.id ? labelButton('Fjern tilbud','ask-remove-quote','quiet full','data-id="'+esc(id)+'" data-quote="'+esc(quote.id)+'"') : '') +
    '</form>');
}
const amount = 'min="0" max="25000000" step="any"';
const percent = 'min="0" max="100" step="any"';
const yearsField = 'required min="1" max="15" step="1"';
const fields = (items,values) => items.map(([key,title,options])=>numberField(key,title,values[key],options)).join('');

function costCar(car) {
  const saved = journey.costs[car.id];
  const quote = quoteFor(car.id,saved?.quoteId);
  const availableQuotes = (journey.quotes[car.id] ?? []).filter(item=>activeQuote(item));
  const input = ownershipInputs(catalog,car,quote,saved);
  const offers = campaignOffers(catalog,car);
  const electric = car.fuel === 'Elbil';
  const plugIn = car.fuel === 'Ladbar hybrid';
  return '<details class="panel cost-car"><summary>' + esc(carTitle(car)) + '<small>' + esc(car.trim) + '</small></summary>' +
    '<fieldset class="form-grid" aria-label="' + esc(carTitle(car) + ' · ' + car.trim) + '" data-cost-id="' + car.id +
    '" data-quote-id="'+esc(quote?.id ?? '')+'">' +
    (offers.length ? select('offerId','Lån',[['','Ordinært lån'],...offers.map(offer=>[offer.id,pct(offer.rate) + ' i ' + offer.months + ' mnd.'])],
      input.promotion?.id) : '') +
    '<p class="muted small full" data-campaign-terms hidden></p>' +
    '<div class="form-grid full" data-campaign-fees' + (input.promotion ? '' : ' hidden') + '>' +
    fields([['campaignSetup','Etableringsgebyr (kr)',amount],['campaignFee','Termingebyr (kr/mnd.)',amount]],input) + '</div>' +
    fields([['price','Kontantpris levert (kr)','min="1" max="25000000" step="1"']],input) +
    (availableQuotes.length > 1 ? select('quoteId','Forhandlertilbud',[['','Velg et tilbud'],...availableQuotes.map((item,index)=>
      [item.id,(item.dealer || 'Tilbud '+(index+1)) + ' · ' + nok(quoteTotal(item))])],quote?.id) : '') +
    (availableQuotes.length ? labelButton(quote ? 'Bruk eget tilbud · ' + nok(quote.price) : 'Bruk valgt tilbud',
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

function cost(cars) {
  if (!cars.length) return detail(null);
  const previous = cars.length === 1 ? journey.costs[cars[0].id] : null;
  const settings = {...defaultCostSettings,...(previous ?? {}),...journey.costSettings};
  const plug = cars.some(car=>['Elbil','Ladbar hybrid'].includes(car.fuel));
  const fuel = cars.some(car=>car.fuel !== 'Elbil');
  return '<section class="section page-head"><h1>Eierkostnad</h1><p>' + esc(cars.length > 1 ?
    cars.length + ' varianter med samme eiertid og kjørelengde' : carTitle(cars[0]) + ' · ' + cars[0].trim) + '</p></section>' +
    '<section class="section cost-first"><div class="cost-summary-heading"><div><h2 id="cost-heading">Anslått eierkostnad</h2>' +
    '<p class="muted small" id="cost-period"></p></div>' + labelButton('Juster tall','cost-adjust','btn outline','aria-controls="cost-editor"','filter') +
    '</div><div id="cost-result" class="cost-result" aria-labelledby="cost-heading" tabindex="-1"></div>' +
    '<p class="muted small" id="cost-announcement" role="status"></p></section>' +
    '<section class="section"><details id="cost-editor" class="panel form-details"><summary>Innstillinger for beregningen</summary>' +
    '<form id="cost-form" class="stack">' +
    '<div class="form-grid"><h2 class="full">Eiertid og kjøring</h2>' +
    fields([['years','Eiertid (år)',yearsField],['annualKm','Kjøring per år (km)','required ' + amount]],settings) +
    '<details class="full form-details" id="cost-common"><summary>Lån, energi og andre utgifter</summary><div class="form-grid">' +
    fields([['depositPercent','Egenkapital (%)','required ' + percent],['rate','Nominell rente (%)','required min="0" max="50" step="any"'],
      ['termYears','Nedbetalingstid (år)',yearsField],['setup','Etableringsgebyr (kr)','required ' + amount],
      ['monthlyFee','Termingebyr (kr/mnd.)','required ' + amount],['otherAnnual','Bom og andre utgifter (kr/år)','required ' + amount]],settings) +
    (plug ? fields([['electricityPrice','Hjemmelading (kr/kWh)','required ' + amount],
      ['chargeAwayPercent','Lading borte (%)','required ' + percent],['awayElectricityPrice','Lading borte (kr/kWh)',amount]],settings) : '') +
    (fuel ? fields([['fuelPrice','Drivstoffpris (kr/l)','required ' + amount]],settings) : '') + '</div></details></div>' +
    cars.map(costCar).join('') + '<button type="submit" class="btn primary">Lagre beregning</button></form></details></section>';
}

function costFormFields(parent,names) {
  return Object.fromEntries([...parent.querySelectorAll('input[name]')].filter(field=>names.includes(field.name))
    .map(field=>[field.name,Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : null]));
}

const costCarFields = ['price','resalePercent','insuranceAnnual','serviceAnnual','energyUse','fuelUse','powerShare','campaignSetup','campaignFee'];
const draftKey = () => current().ids?.slice().sort().join(',');
const draftField = field => (field.closest('[data-cost-id]')?.dataset.costId ?? '') + '/' + field.name;

function captureCostDraft() {
  const form = $('cost-form');
  if (!form || !current().costDrafted) return;
  const editor = $('cost-editor');
  costDrafts.delete(draftKey());
  costDrafts.set(draftKey(),{
    entries:Object.fromEntries([...form.querySelectorAll('input[name],select[name]')].map(field=>[draftField(field),field.value])),
    open:editor.open,
    common:$('cost-common').open,
    cars:[...form.querySelectorAll('[data-cost-id]')].map(box=>({
      id:box.dataset.costId,open:box.closest('details').open,useQuote:box.dataset.useQuote,quoteId:box.dataset.quoteId
    }))
  });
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

function latestDraft() {
  for (const [key] of [...costDrafts].reverse()) {
    const ids = key.split(',');
    const cars = carsFor(ids);
    if (cars.length===ids.length && cars.length) {
      return {ids,title:cars.length===1 ? carTitle(cars[0])+' · '+cars[0].trim : cars.map(carTitle).join(' · ')};
    }
  }
  return null;
}

function restoreCostDraft() {
  const form = $('cost-form');
  const draft = costDrafts.get(draftKey());
  if (!form || !draft) return;
  current().costDrafted = true;
  for (const field of form.querySelectorAll('input[name],select[name]')) {
    const value = draft.entries[draftField(field)];
    if (value !== undefined) field.value = value;
  }
  $('cost-editor').open = draft.open;
  $('cost-common').open = draft.common;
  for (const box of form.querySelectorAll('[data-cost-id]')) {
    const entry = draft.cars.find(item=>item.id===box.dataset.costId);
    if (!entry) continue;
    box.closest('details').open = entry.open;
    box.dataset.useQuote = entry.useQuote;
    box.dataset.quoteId = entry.quoteId ?? '';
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

function updateCostCar(box, resetPrice = false, preferQuote = false) {
  const car = byId.get(box.dataset.costId);
  const quote = box.dataset.quoteId ? quoteFor(car.id,box.dataset.quoteId) : null;
  const select = box.querySelector('select[name="offerId"]');
  const offerId = select?.value;
  const saved = journey.costs[car.id];
  const input = ownershipInputs(catalog,car,quote,saved,resetPrice ? offerId ?? '' : undefined,preferQuote);
  const priceField = box.querySelector('[name="price"]');
  if (resetPrice) priceField.value = input.price ?? '';
  if (resetPrice || box.dataset.useQuote === undefined) box.dataset.useQuote = String(input.useQuote);
  const promotion = campaignOffers(catalog,car).find(offer=>offer.id===offerId);
  const terms = box.querySelector('[data-campaign-terms]');
  terms.hidden = !promotion;
  terms.textContent = promotion ? pct(promotion.rate) + ' nominell rente i ' + promotion.months + ' mnd., deretter ' +
    pct(promotion.afterRate) + '. Minst ' + pct(promotion.minDeposit) + ' egenkapital. Løpetid ' + promotion.loanYears + ' år.' : '';
  box.querySelector('[data-campaign-fees]').hidden = !promotion;
  for (const [name,key] of [['campaignSetup','setup'],['campaignFee','monthlyFee']]) {
    const field = box.querySelector('[name="' + name + '"]');
    field.disabled = !promotion;
    if (resetPrice) field.value = promotion?.[key] ?? '';
  }
  const info = ownershipPriceInfo(priceField.valueAsNumber,
    {...input,promotion,base:promotion?.financePrice ?? input.market.value},quote,box.dataset.useQuote === 'true');
  box.querySelector('[data-price-info]').textContent = info.label;
  return {car,promotion,info};
}

function info() {
  return '<section class="section page-head"><h1>Om guiden</h1><p>Katalog datert ' + esc(dateLabel(catalog.updated)) + '.</p></section>' +
    '<section class="section"><div class="panel stack"><h2>Datagrunnlag</h2><p>Pris og spesifikasjoner kan endre seg. Sjekk totalpris, levering og utstyr med forhandleren før du bestiller.</p>' +
    (build.origin ? labelButton('Se etter katalogoppdatering', 'refresh', 'btn outline') +
      link('Om guiden og kildene på nett', build.origin + '/om/') : '<p class="muted">Denne utgaven bruker katalogen som følger med appen.</p>') +
    '</div></section><section class="section"><div class="panel stack"><h2>Personvern</h2><p>Favoritter, sammenligninger, bilkrav, kalkulatorvalg og notater lagres på enheten. Du kan slette dem her.</p>' +
    '<p>Åpner du en kilde, gjelder vilkårene hos den du besøker. Ved deling eller opprettelse av en kalenderavtale sendes kun opplysningene du velger å dele.</p>' +
    (build.origin ? '<p>Appen ser jevnlig etter en nyere katalog. Tjenesten mottar en vanlig nettforespørsel uten egne notater eller valg.</p>' +
      link('Personvern på nett',build.origin + '/personvern/') : '') +
    labelButton('Slett lokale opplysninger', 'clear', 'btn outline') + '</div></section>' +
    (build.origin ? '<section class="section"><div class="panel stack"><h2>Hjelp</h2>' +
      link('Hjelp og kontakt', build.origin + '/kontakt/') + '</div></section>' : '');
}

function render({ keepScroll = false, focus = true } = {}) {
  const view = current();
  const car = byId.get(view.id);
  const split = wideSearch.matches && activeTab === 'search' && ['search','detail'].includes(view.type);
  const top = stack.length > 1 ? glyphButton('Tilbake', 'back', 'back') : '<span class="brand-mark">' + icon('logo') + '</span>';
  $('top').innerHTML = '<div class="top-inner">' + top + '<span class="brand">Bilkjøpsguide</span>' +
    (view.type === 'info' ? '<span></span>' : glyphButton('Om guiden og personvern', 'info', 'settings')) + '</div>';
  $('nav').innerHTML = '<div class="nav-inner">' + tabs.map(([id,label,symbol]) => {
    const picks = id === 'compare' ? journey.compare.length : 0;
    return '<button type="button" data-do="tab" data-id="' + id + '"' +
      (id === activeTab ? ' aria-current="page"' : '') + (picks ? ' aria-label="Sammenlign, '+picks+' valgt"' : '') +
      '><span class="nav-icon">' + icon(symbol) + (picks ? '<b aria-hidden="true">'+picks+'</b>' : '')+
      '</span><span>' + label + '</span></button>';
  }).join('') + '</div>';
  const pages = {home, search:searchPage, buyer, detail:()=>detail(car), compare:comparison, saved,
    drive:()=>drive(view.id,car), quotes:()=>quotePage(view.id,car), cost:()=>cost(carsFor(view.ids)), info};
  if ($('search-pane')) searchPaneScroll = $('search-pane').scrollTop;
  $('screen').innerHTML = split ?
    '<div class="search-split"><div id="search-pane" role="region" aria-label="Finn bil">'+searchPage()+
    '</div><div id="detail-pane" role="region" aria-label="Valgt variant" tabindex="-1">' +
    (view.type==='detail' ? detail(car) : '<p class="section panel muted">Velg en bil for å se den her.</p>')+'</div></div>' : pages[view.type]();
  $('screen').dataset.view = view.type;
  if ($('results')) showResults();
  if (view.type === 'cost') {
    for (const box of $('screen').querySelectorAll('[data-cost-id]')) updateCostCar(box,false,true);
    restoreCostDraft();
    showCost();
  }
  if ($('garage-result') && (journey.garage.length || journey.garage.width)) showGarage();
  if (split) {
    $('search-pane').scrollTop = searchPaneScroll;
    $('detail-pane').scrollTop = view.detailScroll ?? 0;
  }
  if (!keepScroll) window.scrollTo(0, view.scroll ?? 0);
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

function revealFocus(target) {
  if (!$('screen').contains(target) || target === $('screen') || $('sheet').open) return;
  const rect = target.getBoundingClientRect();
  const top = $('top').getBoundingClientRect().bottom + 5;
  const bottom = $('nav').getBoundingClientRect().top - 5;
  if (rect.top < top || rect.height >= bottom-top) window.scrollBy(0,rect.top-top);
  else if (rect.bottom > bottom) window.scrollBy(0,rect.bottom-bottom);
}

function park() {
  if (noteTimer) saveDrive();
  if (current().type === 'cost') captureCostDraft();
  clearToast();
  suggesting = false;
  sheetReturn = null;
  if ($('sheet').open) $('sheet').close();
  current().scroll = window.scrollY;
  if ($('search-pane')) searchPaneScroll = $('search-pane').scrollTop;
  if ($('detail-pane')) current().detailScroll = $('detail-pane').scrollTop;
}

function selectTab(tab,{fresh = false,root = false} = {}) {
  if (!tabStacks.has(tab)) return;
  park();
  activeTab = tab;
  if (fresh) tabStacks.set(tab,[{type:tab}]);
  stack = tabStacks.get(tab);
  if (root) stack.splice(1);
  render();
}

function go(type, id, trigger = document.activeElement) {
  const returnFocus = focusKey(trigger);
  park();
  const next = {type,id,returnFocus};
  if (type === 'cost') next.ids = Array.isArray(id) ? id : id ? [id] : carsFor(compareIds()).map(car=>car.id);
  if (type==='detail' && current().type==='detail' && trigger?.closest('#search-pane')) stack[stack.length-1] = next;
  else stack.push(next);
  render();
  if (type==='detail') $('detail-pane')?.focus({preventScroll:true});
}
function back() {
  if ($('sheet').open) { $('sheet').close(); return true; }
  if (stack.length <= 1) {
    if (current().type === 'home') return false;
    selectTab('home');
    return true;
  }
  park();
  const previous = stack.pop();
  render({focus:false});
  if (!restoreFocus(previous.returnFocus)) $('screen').focus({preventScroll:true});
  return true;
}
function filterSheet() {
  const optionList = values => [['','Alle'],...unique(values).map(value=>[value,value])];
  const checkbox = (name, label) => '<label class="check"><input name="' + name + '" type="checkbox" value="1"' +
    (filters[name] ? ' checked' : '') + '> ' + label + '</label>';
  openSheet('Filtre','<form id="filter-form" class="filter-form">' +
    '<div class="filter-body"><div class="form-grid">' +
    numberField('price','Makspris (kr)',filters.price,'min="1" max="25000000" step="1" placeholder="Valgfritt"') +
    select('fuel','Drivstoff',optionList(catalog.cars.map(car=>car.fuel)),filters.fuel) +
    select('brand','Bilmerke',optionList(catalog.cars.map(car=>car.brand)),filters.brand) +
    select('body','Biltype',optionList(catalog.cars.map(car=>car.body)),filters.body) +
    numberField('range','Min. rekkevidde (km WLTP)',filters.range,'min="1" max="1500" placeholder="Valgfritt"') +
    select('sort','Sorter',Object.entries(sortLabels),filters.sort || firstFilters.sort) + '</div>' +
    '<details class="form-details" id="filter-extra"><summary>Flere filtre</summary><div class="form-grid">' +
    select('drive','Drivlinje',optionList(catalog.cars.map(car=>car.drive)),filters.drive) +
    select('availability','Salgsstatus',[['','Alle'],['I salg','I salg · bestilling og lager'],['Oppført for salg','Oppført for salg'],
      ['Lagerbil','Lagerbil'],['Kommende','Kommende'],['Avklar med forhandler','Avklar med forhandler']],filters.availability) +
    numberField('boot','Min. bagasjerom (l)',filters.boot,'min="1" max="5000"') +
    numberField('tow','Min. tilhengervekt (kg)',filters.tow,'min="1" max="5000"') +
    numberField('seats','Min. antall seter',filters.seats,'min="1" max="12"') +
    select('show','Vis',[['','Automatisk'],...Object.entries(showLabels)],filters.show) +
    checkbox('verified','Kun sjekkede priser') + checkbox('estimate','Ta med prisanslag ved makspris') +
    checkbox('offer','Kun med kampanje') + checkbox('rate','Kun med kampanjerente') +
    checkbox('china','Kinesiske elbilmerker') + '</div></details></div>' +
    '<footer class="filter-footer">' + labelButton('Nullstill','reset-filters','btn outline') +
    '<button type="submit" class="btn primary" id="apply-filters" aria-live="polite">Vis treff</button></footer></form>','filter-sheet');
  updateFilterPreview();
}

function filterValues(form) {
  const values = Object.fromEntries(new FormData(form));
  return {...catalogFilters({...values,highlight:filters.highlight}),q:filters.q,availability:values.availability ?? firstFilters.availability};
}

function updateFilterPreview(changed) {
  const form = $('filter-form');
  const {estimate,verified,price} = form.elements;
  estimate.disabled = !price.value;
  if (changed === estimate && estimate.checked) verified.checked = false;
  if (changed === verified && verified.checked) estimate.checked = false;
  const total = mobileResults(catalog,filterValues(form)).cars.length;
  $('apply-filters').textContent = 'Vis ' + total + ' treff';
}

function resetFilters() {
  const form = $('filter-form');
  for (const field of form.elements) {
    if (!field.name) continue;
    if (field.type === 'checkbox') field.checked = false;
    else field.value = firstFilters[field.name] ?? '';
  }
  $('filter-extra').open = false;
  form.querySelector('.filter-body').scrollTop = 0;
  updateFilterPreview();
}
function variantSheet(car) {
  const choices = modelVariants(catalog,car).sort((a,b)=>Number(b.id===car.id)-Number(a.id===car.id) ||
    (priceFor(a).value ?? Infinity)-(priceFor(b).value ?? Infinity));
  openSheet('Velg variant','<p class="muted">' + esc(carTitle(car)) + '</p><div class="variant-list">' +
    choices.map(variant=>{
      const active = variant.id===car.id;
      const facts = [variant.range && measure(variant.range,'km WLTP'),variant.drive].filter(Boolean).join(' · ');
      return '<button type="button" data-do="choose-variant" data-id="' + esc(variant.id) + '"' +
        (active ? ' aria-current="true"' : '') + '><span><strong>' + esc(variant.trim) + '</strong><small>' + esc(facts) +
        '</small></span><span><strong>' + esc(priceText(variant)) + '</strong><small>' +
        esc(priceStatus(priceFor(variant))) + '</small></span>' + icon(active ? 'check' : 'chevron') + '</button>';
    }).join('') + '</div>');
}
function openSheet(title, body, style = '') {
  const sheet = $('sheet');
  if (!sheet.open) sheetReturn = focusKey(document.activeElement);
  sheet.className = style;
  sheet.innerHTML = '<div class="sheet-head"><h2 id="sheet-title">' + esc(title) + '</h2>' + glyphButton('Lukk','close','close') + '</div>' + body;
  if (!sheet.open) sheet.showModal();
}
function showCost(persist = false) {
  cancelAnimationFrame(costFrame);
  const form = $('cost-form');
  if (!form) return;
  const settings = {...defaultCostSettings,...costFormFields(form,costSettingsFields)};
  const sharedInvalid = [...form.querySelectorAll('input[name]')].some(field=>
    costSettingsFields.includes(field.name) && !field.validity.valid);
  const items = [...form.querySelectorAll('[data-cost-id]')].map(box=>{
    const {car,promotion,info} = updateCostCar(box,false,box.dataset.useQuote === 'true');
    const values = costFormFields(box,costCarFields);
    values.powerShare ??= car.fuel === 'Elbil' ? 100 : 0;
    const invalid = [...box.querySelectorAll('input')].find(field=>!field.validity.valid)?.name;
    const missing = invalid || (values.price==null ? 'price' :
      settings.annualKm>0 && values.powerShare>0 && values.energyUse==null ? 'energyUse' :
      settings.annualKm>0 && values.powerShare<100 && values.fuelUse==null ? 'fuelUse' : '');
    const loanOffer = promotion ? {...promotion,setup:values.campaignSetup,monthlyFee:values.campaignFee} : null;
    const estimate = sharedInvalid || invalid ? null : ownershipCost(settings,{...values,promotion:loanOffer});
    return {car,estimate,info,promotion,missing,values,loanOffer,quoteId:box.dataset.quoteId,useQuote:box.dataset.useQuote === 'true'};
  });
  if (persist) {
    for (const {car,values,promotion,useQuote,quoteId} of items) {
      journey.costs[car.id] = {...values,offerId:promotion?.id ?? '',useQuote,quoteId};
    }
    journey.costSettings = settings;
    if (save()) $('cost-announcement').textContent = 'Beregningen er lagret på enheten.';
  }
  const comparable = items.length > 1 && items.every(({estimate,info})=>estimate && !estimate.missingFees && info.confirmed);
  const lowest = comparable ? Math.min(...items.map(({estimate})=>estimate.monthly)) : null;
  const row = (label,value) => '<div><dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>';
  const missingLabels = {price:'Legg inn kjøpspris',energyUse:'Fyll inn strømforbruk',fuelUse:'Fyll inn drivstofforbruk'};
  const expanded = new Set([...$('cost-result').querySelectorAll('details[open]')].map(item=>item.dataset.summaryCar));
  $('cost-period').textContent = (settings.years ?? '–') + ' år · ' + measure(settings.annualKm,'km per år');
  $('cost-result').innerHTML = '<div class="cost-grid">' + items.map(({car,estimate,info,promotion,missing,values,loanOffer})=>
    '<article class="panel cost-card"><div class="cost-card-head"><div><h3>' + esc(carTitle(car)) +
    '</h3><p class="muted small">' + esc(car.trim) + '</p></div>' +
    '</div>' + (estimate ?
      costScenarios(settings,{...values,promotion:loanOffer},car.id,expanded) +
      '<dl class="cost-key-numbers">' + row('Ut av konto i starten per måned',nok(estimate.monthlyPayments)) +
      row('Betales ved kjøp',nok(estimate.cashAtPurchase)) + '</dl><p class="muted small">' + esc(info.label) + '</p>' +
      (lowest != null && estimate.monthly - lowest >= 1 ?
        '<p class="muted small">Ca. ' + esc(nok(estimate.monthly - lowest)) + ' mer per måned i dette regnestykket.</p>' : '') +
      (estimate.missingFees ? '<p class="cost-warning">Anslag uten alle kampanjegebyrer.</p>' : '') +
      '<details class="form-details" data-summary-car="' + car.id + '"' + (expanded.has(car.id) ? ' open' : '') +
      '><summary>Se regnestykket</summary><dl class="cost-breakdown">' + row('Totalt over eiertiden',nok(estimate.total)) +
      (estimate.monthlyPaymentsLater == null ? '' : row('Ut av konto etter kampanjeperioden',nok(estimate.monthlyPaymentsLater))) +
      row('Anslått restgjeld ved salg',nok(estimate.remainingDebt)) + row('Anslått salgsverdi',nok(estimate.resale)) + '</dl></details>' :
      (promotion && settings.depositPercent < promotion.minDeposit ?
        '<p class="cost-warning">Kampanjen krever minst ' + esc(pct(promotion.minDeposit)) + ' egenkapital.</p>' :
        promotion && settings.depositPercent === 100 ? '<p class="cost-warning">Velg ordinært lån for å regne på kontantkjøp.</p>' :
        '<p class="muted small">' + (sharedInvalid ? 'Kontroller de felles tallene.' : 'Beregningen trenger flere tall.') + '</p>') +
      labelButton(sharedInvalid ? 'Juster felles tall' : missingLabels[missing] || 'Juster tall for bilen','cost-adjust','btn outline',
        sharedInvalid ? '' : 'data-id="' + car.id + '" data-field="' + esc(missing) + '"')) + '</article>').join('') + '</div>' +
    '<p class="muted small cost-example">Startverdiene er regneeksempler.' +
    (items.length > 1 && !comparable ? ' Pris, forbruk eller gebyrer må avklares før differansen vises.' : '') + '</p>';
}

function costScenarios(settings,car,id,expanded) {
  const cases = ownershipScenarios(settings,car);
  const badge = scenario=>'<div><dt>'+scenario.label+'</dt><dd>'+
    esc(nok(scenario.estimate?.monthly))+'</dd></div>';
  const factor = scenario=>{
    const energyPrice = scenario.inputs.powerShare===0 ? nok(scenario.settings.fuelPrice)+'/l' :
      decimal(scenario.settings.electricityPrice)+' kr/kWh hjemme · '+decimal(scenario.settings.awayElectricityPrice)+' kr/kWh borte' +
      (scenario.inputs.powerShare<100 ? ' · '+decimal(scenario.settings.fuelPrice)+' kr/l' : '');
    return '<div><dt>'+scenario.label+'</dt><dd>'+esc(pct(scenario.inputs.resalePercent)+' salgsverdi · '+
      (settings.depositPercent<100 ? pct(scenario.inputs.promotion?.afterRate ?? scenario.settings.rate)+
      (scenario.inputs.promotion ? ' rente etter kampanje · ' : ' rente · ') : '')+energyPrice)+'</dd></div>';
  };
  return '<p class="muted small scenario-unit">Eierkostnad per måned</p>' +
    '<dl class="scenario-grid" aria-label="Eierkostnad per måned i tre scenarioer">'+cases.map(badge).join('')+'</dl>' +
    '<details class="form-details" data-summary-car="'+id+'-scenarios"'+(expanded.has(id+'-scenarios')?' open':'')+
    '><summary>Hva endrer anslaget?</summary><dl class="scenario-factors">'+cases.map(factor).join('')+'</dl></details>';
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
  save();
}
function share(text) {
  if (native('share', text)) return;
  if (navigator.share) navigator.share({text}).catch(() => {});
  else openSheet('Del', '<label>Kopier teksten<textarea readonly rows="6">' + esc(text) + '</textarea></label>');
}
function toggle(action, id) {
  const key = action === 'favorite' ? 'favorites' : 'compare';
  const old = journey[key];
  const present = old.includes(id);
  if (!present && key === 'compare' && old.length >= 3) {
    toast('Du kan sammenligne tre biler. Fjern en bil for å legge til en annen.');
    return;
  }
  journey[key] = present ? old.filter(item => item !== id) : [...old, id];
  if (key==='favorites') {
    if (present) delete journey.priceWatches[id];
    else recordPrices();
  }
  save();
  render({keepScroll:true,focus:false});
  [...$('screen').querySelectorAll('[data-do="' + action + '"]')].find(item => item.dataset.id === id)?.focus({preventScroll:true});
  if (key === 'compare') toast(present ? 'Fjernet fra sammenligning' : 'Lagt til i sammenligning');
  else toast(present ? 'Fjernet fra lagrede biler' : 'Lagret');
}
async function refresh(announce = false) {
  if (!build.origin || refreshRunning || (!announce && Date.now() - checkedAt < 6 * 60 * 60 * 1000)) return;
  refreshRunning = true;
  checkedAt = Date.now();
  if (announce) toast('Ser etter ny katalog …');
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
      if (announce) toast('Appen har allerede siste tilgjengelige katalog for denne utgaven.');
      return;
    }
    installCatalog(data);
    setStorage(catalogKey, data);
    if (recordPrices()) save();
    if (['info','home','saved'].includes(current().type) && !$('sheet').open) {
      const focus = focusKey(document.activeElement);
      const backupOpen = $('backup-panel')?.open;
      render({keepScroll:true,focus:false});
      if (backupOpen) $('backup-panel').open = true;
      restoreFocus(focus);
    }
    if (current().type === 'search' && document.activeElement?.id !== 'query') showResults();
    if (announce) toast('Katalogen er oppdatert');
  } catch {
    if (announce) toast('Katalogen kunne ikke oppdateres. Du kan fortsatt bruke den lagrede utgaven.');
  } finally {
    refreshRunning = false;
  }
}
const presets = {
  budget:{price:'350000',sort:'price'},family:{boot:'450'},range:{range:'450',fuel:'Elbil',sort:'range'},
  tow:{tow:'1200'},verified:{verified:'1'}
};
function startSearch(preset = {}) {
  filters = {...firstFilters,...preset};
  count = pageSize;
  selectTab('search',{fresh:true});
  searchPaneScroll = 0;
  if ($('search-pane')) $('search-pane').scrollTop = 0;
}

function saveSearch() {
  const query = searchQuery();
  const label = [filters.q.trim(),filters.brand,filters.body,filters.price && 'Inntil ' + nok(Number(filters.price)),filters.fuel,filters.drive,
    filters.range && measure(Number(filters.range),'km WLTP'),filters.boot && measure(Number(filters.boot),'l bagasje'),
    filters.tow && measure(Number(filters.tow),'kg henger'),filters.seats && filters.seats + ' seter eller mer',
    filters.offer && 'Kampanje',filters.rate && 'Kampanjerente',filters.china && 'Kinesiske elbilmerker',filters.verified && 'Sjekket pris',
    filters.estimate && 'Med prisanslag',filters.highlight && 'Fremhev '+catalogHighlights[filters.highlight],filters.availability].filter(Boolean).join(' · ');
  if (journey.searches.some(item=>item.query===query)) { toast('Søket er allerede lagret'); return; }
  if (journey.searches.length>=12) { toast('Fjern et lagret søk før du lagrer et nytt.'); return; }
  journey.searches = createBackup({searches:[{query,label},...journey.searches]},false).searches;
  save();
  const key=focusKey(document.activeElement);
  showResults();
  restoreFocus(key);
  toast('Søket er lagret');
}

function importBackup(text) {
  try {
    const merged = mergeBackup(journey,parseBackup(text));
    const next = normalizeJourney({...journey,...merged});
    if (!save(next)) return;
    journey = next;
    if (current().type === 'saved') {
      render({keepScroll:true,focus:false});
      $('backup-panel').open = true;
      $('backup-panel').querySelector('[data-do="backup-import"]').focus();
    }
    toast('Kopien er lagt til.' + (merged.overflow ? ' Ekstra sammenligningsbiler ligger i Lagret.' : '') +
      (merged.conflicts ? ' Lokale notater og tilbud ble beholdt der de var forskjellige.' : ''));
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
  if (typeof route !== 'string' || route.length>2000) return;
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
  const defaultAt = quote?.until ? new Date(quote.until+'T10:00:00').getTime() : next.getTime();
  const localTime = timestamp=>{
    const date = new Date(timestamp);
    return new Date(timestamp - date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  };
  openSheet(quote ? 'Påminnelse om tilbudsfrist' : 'Påminnelse om prøvekjøring',
    '<form id="reminder-form" class="stack" data-id="'+esc(id)+'" data-key="'+esc(key)+'"><label>Varsle meg<input name="when" '+
    'type="datetime-local" required value="'+esc(localTime(old > Date.now() ? old : Math.max(defaultAt,Date.now()+15*60000)))+'"></label>'+
    '<p class="muted small">Varslet lagres bare på denne enheten.</p>'+
    '<button type="submit" class="btn primary">Sett påminnelse</button>'+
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
    case 'tab': selectTab(id,{root:id==='home'}); break;
    case 'open-tab-root': selectTab(id,{root:true}); break;
    case 'back': back(); break;
    case 'close': $('sheet').close(); break;
    case 'search-start': startSearch(); break;
    case 'preset': startSearch(presets[id]); break;
    case 'find-more': selectTab('search',{root:true}); break;
    case 'more':
      if ($('results')) { count += pageSize; showResults(); }
      else {
        current().buyerLimit = (current().buyerLimit ?? 6) + pageSize;
        render({keepScroll:true,focus:false});
      }
      break;
    case 'buyer': go('buyer',null,button); break;
    case 'detail': case 'drive': case 'cost': case 'quotes': go(action,id,button); break;
    case 'resume-draft': {
      const draft = latestDraft();
      if (draft) go('cost',draft.ids,button);
      break;
    }
    case 'leave-shared': delete current().sharedIds; render(); break;
    case 'info': go('info',null,button); break;
    case 'filters': filterSheet(); break;
    case 'reset-filters': resetFilters(); break;
    case 'relax-filter':
      if (button.dataset.value) filters[id] = button.dataset.value;
      else delete filters[id];
      count = pageSize;
      showResults();
      $('result-count').focus();
      break;
    case 'suggestion':
      $('query').value = id;
      filters.q = id;
      suggesting = false;
      count = pageSize;
      showResults();
      $('result-count').focus();
      break;
    case 'remove-filter':
      if (Object.hasOwn(firstFilters,id)) filters[id] = firstFilters[id];
      else delete filters[id];
      if (id === 'price') delete filters.estimate;
      count = pageSize;
      showResults();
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
    case 'choose-variant':
      if (!car) break;
      sheetReturn = null;
      $('sheet').close();
      current().id = id;
      current().scroll = 0;
      render();
      break;
    case 'favorite': case 'compare-toggle': toggle(action,id); break;
    case 'share-car': if (car) share(carTitle(car) + ' · ' + car.trim + '\n' + priceText(car) +
      '\n' + priceStatus(priceFor(car)) +
      (build.origin && publishedIds.has(car.id) ? '\n' + build.origin + carHref(car.id) : '') + '\nBilkjøpsguide'); break;
    case 'share-compare': {
      const cars = carsFor(compareIds());
      const comparisonUrl = build.origin && cars.every(item => publishedIds.has(item.id))
        ? '\n\n' + build.origin + '/sammenlign/?biler=' + cars.map(item => item.id).join(',') : '';
      share('Min sammenligning i Bilkjøpsguide\n' + cars.map(item =>
        carTitle(item) + ' · ' + item.trim + ' · ' + priceText(item)).join('\n') + comparisonUrl);
      break;
    }
    case 'edit-quote': quoteEditor(id,button.dataset.quote); break;
    case 'ask-remove-quote':
      openSheet('Fjerne tilbudet?',labelButton('Fjern tilbud','remove-quote','btn primary wide',
        'data-id="'+esc(id)+'" data-quote="'+esc(button.dataset.quote)+'"'));
      break;
    case 'remove-quote': {
      const quoteId = button.dataset.quote;
      journey.quotes[id] = (journey.quotes[id] ?? []).filter(item=>item.id!==quoteId);
      if (quoteId==='tidligere-tilbud' && journey.notes[id]) {
        journey.notes[id].price = null;
        journey.notes[id].until = '';
      }
      const key = 'quote.'+id+'.'+quoteId;
      delete journey.reminders[key];
      native('cancel-reminder',key);
      save();
      $('sheet').close();
      render({keepScroll:true});
      toast('Tilbudet er fjernet');
      break;
    }
    case 'reminder': openReminder(id,button.dataset.key); break;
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
    case 'save-search': saveSearch(); break;
    case 'open-search': {
      const entry = journey.searches[Number(id)];
      if (entry) startSearch({availability:'',...Object.fromEntries(new URLSearchParams(entry.query))});
      break;
    }
    case 'remove-search':
      journey.searches.splice(Number(id),1);
      save();
      render({keepScroll:true,focus:false});
      (document.querySelector('.saved-searches button') || $('backup-panel').querySelector('summary')).focus();
      toast('Søket er fjernet');
      break;
    case 'backup-export': {
      const text = JSON.stringify(createBackup(journey,$('backup-private').checked));
      if (new TextEncoder().encode(text).length > backupLimit) toast('Kopien er større enn 1 MB.');
      else if (!native('export-backup',text)) { downloadBackup(text); toast('Sikkerhetskopien er klar'); }
      break;
    }
    case 'backup-import':
      if (!native('import-backup')) $('backup-file').click();
      break;
    case 'cost-adjust': openCostEditor(id,button.dataset.field); break;
    case 'use-quote': {
      const box = button.closest('[data-cost-id]');
      const quoteId = box.querySelector('[name="quoteId"]')?.value ?? box.dataset.quoteId;
      const quote = quoteId ? quoteFor(id,quoteId) : null;
      if (!quote) { toast('Velg et tilbud først.'); break; }
      const select = box.querySelector('[name="offerId"]');
      if (select) select.value = '';
      box.querySelector('[name="price"]').value = quote.price;
      box.dataset.quoteId = quote.id;
      box.dataset.useQuote = 'true';
      current().costDrafted = true;
      showCost();
      captureCostDraft();
      break;
    }
    case 'clear': openSheet('Slette lokale opplysninger?', '<p>Lagrede biler og søk, sammenligninger, bilkrav, kalkulatorvalg, tilbud og notater fjernes fra appen.</p>' +
      labelButton('Slett opplysningene', 'confirm-clear', 'btn primary wide')); break;
    case 'confirm-clear':
      for (const key of Object.keys(journey.reminders)) native('cancel-reminder',key);
      journey = normalizeJourney(null);
      costDrafts.clear();
      persistDrafts();
      save();
      $('sheet').close();
      render();
      toast('Lokale opplysninger er slettet');
      break;
  }
});
document.addEventListener('input', event => {
  if (event.target.form?.id === 'filter-form') updateFilterPreview(event.target);
  if (event.target.form?.id === 'drive-form') {
    const checked = event.target.form.querySelectorAll('[name="checks"]:checked').length;
    $('drive-progress').textContent = checked + ' av ' + checklist.length;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(saveDrive, 180);
    return;
  }
  if (event.target.form?.id === 'cost-form') {
    current().costDrafted = true;
    if (event.target.name === 'price') event.target.closest('[data-cost-id]').dataset.useQuote = 'false';
    if (!['offerId','quoteId'].includes(event.target.name)) {
      captureCostDraft();
      cancelAnimationFrame(costFrame);
      costFrame = requestAnimationFrame(()=>showCost());
    }
  }
  if (event.target.id === 'query' && !event.isComposing) queueSearch(event.target.value);
});
function queueSearch(value) {
  filters.q = value;
  suggesting = true;
  count = pageSize;
  cancelAnimationFrame(searchFrame);
  searchFrame = requestAnimationFrame(showResults);
}
document.addEventListener('keydown',event=>{
  if (event.key === 'ArrowDown' && event.target.id === 'query' && !$('search-suggestions').hidden) {
    event.preventDefault();
    $('search-suggestions').querySelector('button')?.focus();
  }
  if (event.key === 'Escape' && (event.target.id === 'query' || event.target.closest('#search-suggestions')) &&
    $('search-suggestions') && !$('search-suggestions').hidden) {
    event.preventDefault();
    $('search-suggestions').hidden = true;
    $('query').focus();
  }
});
document.addEventListener('toggle',event=>{
  if (event.target.id==='compare-specs' && current().type==='compare') current().specsOpen = event.target.open;
},true);
document.addEventListener('compositionend',event=>{
  if (event.target.id === 'query') queueSearch(event.target.value);
});
document.addEventListener('change',async event=>{
  const field = event.target;
  if (field.matches('.search-highlight select')) {
    filters.highlight=field.value;
    showResults();
  } else if (field.id === 'only-differences') {
    current().differences = field.checked;
    const cars=carsFor(compareIds());
    $('compare-numbers').innerHTML = comparisonNumbers(cars);
    $('compare-technical').innerHTML = comparisonNumbers(cars,true);
  } else if (field.id === 'backup-file') {
    const file = field.files[0];
    field.value = '';
    if (!file) return;
    if (file.size > backupLimit) { toast('Filen er større enn 1 MB.'); return; }
    try { importBackup(await file.text()); }
    catch { toast('Kunne ikke åpne filen.'); }
  } else if (field.form?.id === 'cost-form' && field.name === 'offerId') {
    current().costDrafted = true;
    updateCostCar(field.closest('[data-cost-id]'),true);
    showCost();
    captureCostDraft();
  } else if (field.form?.id === 'cost-form' && field.name === 'quoteId') {
    const button = field.closest('[data-cost-id]').querySelector('[data-do="use-quote"]');
    const quote = field.value ? quoteFor(button.dataset.id,field.value) : null;
    button.textContent = quote ? 'Bruk eget tilbud · '+nok(quote.price) : 'Bruk valgt tilbud';
  } else if (field.form?.id === 'quote-form' && field.name === 'tires') {
    $('tire-price').hidden = field.value !== 'extra';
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
$('sheet').addEventListener('close',()=>{
  restoreFocus(sheetReturn);
  sheetReturn = null;
});
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (form.id === 'search-form') {
    suggesting = false;
    showResults();
    $('result-count').focus();
    return;
  }
  const data = new FormData(form);
  if (form.id === 'home-search') {
    startSearch({q:String(data.get('q')).trim().slice(0,160)});
  } else if (form.id === 'filter-form') {
    filters = filterValues(form);
    count = pageSize;
    $('sheet').close();
    showResults();
    $('filter-toggle')?.focus({preventScroll:true});
  } else if (form.id === 'buyer-form') {
    journey.criteria = buyerCriteria(Object.fromEntries(data));
    current().matched = true;
    current().buyerLimit = 6;
    save();
    render({keepScroll:true,focus:false});
    $('matches').focus();
  } else if (form.id === 'drive-form') {
    saveDrive(true);
    back();
    toast('Prøvekjøring lagret');
  } else if (form.id === 'quote-form') {
    const {id,quote:quoteId} = form.dataset;
    const amount = name => form.elements.namedItem(name).valueAsNumber;
    const quote = savedQuote({...Object.fromEntries(data),
      id:quoteId || 'tilbud-'+Array.from(crypto.getRandomValues(new Uint32Array(3)),value=>value.toString(36)).join('-'),
      price:amount('price'),fees:amount('fees'),tiresPrice:amount('tiresPrice')});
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
    $('sheet').close();
    render({keepScroll:true});
    toast('Tilbudet er lagret');
  } else if (form.id === 'reminder-form') {
    const {id,key} = form.dataset;
    const at = new Date(String(data.get('when'))).getTime();
    if (!Number.isFinite(at) || at <= Date.now()) { toast('Velg et tidspunkt frem i tid.'); return; }
    const car = byId.get(id);
    const forQuote = key.startsWith('quote.');
    const quote = forQuote ? journey.quotes[id]?.find(item=>key==='quote.'+id+'.'+item.id) : null;
    if (quote?.until && at>=new Date(quote.until+'T23:59:59').getTime()) {
      toast('Velg et tidspunkt før tilbudet utløper.');
      return;
    }
    const title = (forQuote ? 'Tilbudsfrist' : 'Prøvekjøring')+' · '+(car ? carTitle(car)+' '+car.trim : id);
    if (!native('schedule-reminder',JSON.stringify({key,at,car:id,title,route:(forQuote?'quotes:':'drive:')+id}))) {
      toast('Påminnelser er tilgjengelige i mobilappen.');
      return;
    }
    form.querySelector('button[type="submit"]').disabled = true;
  } else if (form.id === 'cost-form') {
    showCost(true);
    $('cost-editor').open = false;
    costDrafts.delete(draftKey());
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
globalThis.bilGuideBack = back;
globalThis.bilGuideRoute = launchRoute;
globalThis.bilGuideMessage = toast;
globalThis.bilGuideBackup = importBackup;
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
  const cached = getStorage(catalogKey);
  if (build.origin && validCatalog(cached)) {
    publishedIds = new Set(cached.cars.map(car => car.id));
    if (newerCatalog(cached,catalog)) installCatalog(cached);
  }
  const nativeDrafts = storedDrafts || globalThis.BilGuideNative?.readCostDrafts?.();
  let drafts = getStorage(draftStorageKey);
  if (nativeDrafts) {
    try { drafts = JSON.parse(nativeDrafts); } catch { /* Keep the previous local selection. */ }
  }
  if (Array.isArray(drafts)) {
    for (const entry of drafts.slice(-8)) {
      if (!Array.isArray(entry)) continue;
      const [key,draft] = entry;
      if (typeof key === 'string' && key.split(',').length<=3 && key.split(',').every(savedId) &&
          draft?.entries && Array.isArray(draft.cars)) costDrafts.set(key,draft);
    }
  }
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
  } else if (initialized) refresh();
});
wideSearch.addEventListener('change',()=>{ if (initialized && activeTab==='search' && !$('sheet').open) render(); });
if (!native('ready')) globalThis.bilGuideStart(getStorage(preferenceKey));
