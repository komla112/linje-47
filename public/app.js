import { carHref, carOffers, carTitle, catalogFilters, catalogPage, comparisonLimit, dateLabel, findCars, garageClearance, hasServiceFilters, invalidPriceRange, isActive, listResults, marketPrice, measure, normalize, nok, pageSize, pct, priceRangeError, priceStatus, resultHighlight, serviceFilterLabel } from './core.js';
import { campaignList, carCard, carImage, catalogPageTitle, catalogViewStamp, comparisonDimensions, comparisonOverview, comparisonRoute, esc, external, icon, resultCount, resultDescription, specValue, winterComparison } from './view.js';
import { serviceComparisonLabel, specs, syncServiceFilters, toggleServicePreset } from './specs.js';
import { bindPurchase, bindShortlist, ownershipDraft, shortlistCard, shortlistEntries } from './purchase-app.js';
import { bindFinance } from './finance-app.js';
import { bindVehiclePurchase } from './vehicle-tools.js';
import { backupLimit, createBackup, downloadBackup, mergeBackup, parseBackup, savedIds, savedNote, savedSearches } from './journey-backup.js';
import { bindSiteMenu, readList, showSavedCounts, toast } from './site-navigation.js';

const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const e = esc;
const params = new URLSearchParams(location.search);
const route = document.body.dataset.previewRoute || location.pathname;
const catalogHeading = $('#catalog-heading');
function showCatalogHeading(savedOnly) {
  if (!catalogHeading) return;
  const title = savedOnly ? 'Lagrede biler' : 'Finn nybil';
  $('h1',catalogHeading).textContent = title;
  $('.crumb [aria-current]',catalogHeading).textContent = savedOnly ? title : 'Finn bil';
  document.title = (savedOnly ? title : catalogPageTitle)+' | Bilkjøpsguiden';
}
showCatalogHeading(params.get('saved')==='1');

const winterSearch=$('#winter-index-search');
if (winterSearch) {
  const groups=all('[data-winter-group]');
  const results=all('[data-winter-result]');
  const count=$('#winter-index-count');
  const empty=$('#winter-index-empty');
  $('#winter-index-tools').hidden=false;
  function filterWinterTests() {
    const terms=normalize(winterSearch.value).trim().split(/\s+/).filter(Boolean);
    for (const result of results) {
      const label=normalize(result.dataset.winterResult);
      result.hidden=!terms.every(term=>label.includes(term));
    }
    for (const group of groups) group.hidden=!$('[data-winter-result]:not([hidden])',group);
    const visible=results.filter(result=>!result.hidden).length;
    count.textContent=visible+(visible===1?' test':' tester');
    empty.hidden=visible>0;
  }
  winterSearch.addEventListener('input',filterWinterTests);
  filterWinterTests();
}

function replaceURL(url,state=history.state) {
  try { history.replaceState(state,'',url); }
  catch (error) { if (location.protocol !== 'file:') throw error; }
}
bindSiteMenu();

function bindHomeSearch(data) {
  const input = $('#hero-q');
  const list = $('#suggestions');
  const form = input.form;
  const status = $('#hero-search-status');
  function close() {
    list.hidden = true;
    status.textContent = '';
  }
  function suggest() {
    const q = input.value.trim();
    if (q.length<2) return close();
    if (!list.hidden && list.dataset.query===q) return;
    list.dataset.query=q;
    const models = listResults(data,{q});
    const oneModel = models.modelCount===1;
    const matches = oneModel ? findCars(data,{q}) : models.cars;
    const count = matches.length ? resultCount({cars:matches,byModel:!oneModel}) : 'Ingen treff';
    list.innerHTML = matches.length ? matches.slice(0,4).map(car=>
      {
        const price = marketPrice(car,data.offers);
        return '<a href="'+carHref(car.id)+'">'+(car.image?carImage(car,'thumb',true):'')+
          '<span class="suggestion-name">'+e(carTitle(car))+'<small>'+e(car.trim)+'</small></span><span class="suggestion-price">'+
          (price.value==null?'Pris avventes':'<strong>'+nok(price.value)+'</strong>'+(!price.verified?'<small>Må bekreftes</small>':''))+'</span></a>';
      }
    ).join('')+'<a href="/biler/?q='+encodeURIComponent(q)+(oneModel?'&amp;show=variants':'')+'">Se '+count+' i biloversikten '+icon('arrow',17)+'</a>'
      : '<p>Ingen treff. Prøv et annet merke eller en annen modell.</p><a href="/biler/">Se alle biler '+icon('arrow',17)+'</a>';
    list.hidden = false;
    status.textContent = matches.length ? count+' funnet. Bruk pil ned for å gå til forslagene.' : count;
  }
  input.addEventListener('input',suggest);
  input.addEventListener('focus',suggest);
  input.addEventListener('click',suggest);
  form.addEventListener('keydown',event=>{
    if (list.hidden) return;
    if (event.key==='Escape') {
      event.preventDefault();
      input.focus();
      close();
    }
    if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
    const links = [input,...all('a',list)];
    const index = links.indexOf(event.target);
    if (index===-1) return;
    event.preventDefault();
    links[(index+links.length+(event.key==='ArrowDown'?1:-1))%links.length].focus();
  });
  document.addEventListener('click',event=>{ if (!form.contains(event.target)) close(); });
  document.addEventListener('focusin',event=>{ if (!form.contains(event.target)) close(); });
  if (document.activeElement===input) suggest();
}

function keep(key, value) {
  try { localStorage.setItem('bilguide:' + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function empty(title, message, action = '') {
  return '<div class="empty panel"><h2>' + e(title) + '</h2><p>' + e(message) + '</p>' + action + '</div>';
}

function bind(data) {
  const byId = new Map(data.cars.map(car => [car.id,car]));
  const validIds = ids => [...new Set(ids)].filter(id => byId.has(id));
  const comparePage = route === '/sammenlign/';
  const onComparisonScreen = comparePage || route==='/eierkostnad/';
  const explicitComparison = comparePage && params.has('biler');
  let favorites = savedIds(readList('favorites'));
  let compare = validIds(explicitComparison ? params.get('biler').split(',') : readList('compare')).slice(0, comparisonLimit);
  const savedGrid = $('#saved-grid');
  const savedSearchList = $('#saved-searches');
  let filterRender = null;
  let compareRender = null;

  function renderOtherNotes(notes = shortlistEntries()) {
    const items = Object.entries(notes).flatMap(([id,entry])=>{
      const car = byId.get(id);
      if (car && favorites.includes(id)) return [];
      const note = savedNote(entry);
      if (!note.text && !note.price && !note.checks.length) return [];
      if (!car) return '<li>'+shortlistCard({id,brand:'',model:id.replaceAll('-',' '),trim:'(ute av katalogen)'},note,true)+'</li>';
      return '<li><a class="text-link" href="'+carHref(id)+'">'+e(carTitle(car)+' · '+car.trim)+'</a>'+shortlistCard(car,note)+'</li>';
    });
    $('#saved-other-notes').hidden = !items.length;
    $('#saved-notes-list').innerHTML = '<ul>'+items.join('')+'</ul>';
  }

  function updateSavedCars() {
    const count = savedGrid.querySelectorAll('.car-card').length;
    $('#saved-cars-title').textContent = 'Lagrede biler ('+count+')';
    $('#saved-find-more').hidden = !count;
    $('#saved-missing-cars').hidden = count===favorites.length;
    if (!count) savedGrid.innerHTML = '<div class="empty panel"><h3>Ingen lagrede biler ennå</h3><p>Trykk på hjertet ved en bil for å lagre den her.</p><a class="button dark small" href="/biler/">Finn biler</a></div>';
  }

  function renderSavedCars() {
    const notes = shortlistEntries();
    savedGrid.innerHTML = validIds(favorites).reverse().map(id=>{
      const car = byId.get(id);
      return carCard(car,data,false,'price',shortlistCard(car,notes[id]));
    }).join('');
    updateSavedCars();
    renderOtherNotes(notes);
  }

  function renderSavedSearches() {
    const entries = savedSearches(readList('searches-v1'));
    $('#saved-search-title').textContent = 'Lagrede søk ('+entries.length+')';
    savedSearchList.innerHTML = entries.length ? '<ul>'+entries.map(({query,label})=>
      '<li><a class="text-link" href="/biler/?'+e(query)+'">'+e(label)+'</a><button type="button" class="icon-button light" data-remove-saved-search="'+e(query)+'" aria-label="Fjern søket '+e(label)+'">'+icon('close',16)+'</button></li>'
    ).join('')+'</ul>' : '<p>Velg «Lagre søket» i biloversikten for å finne igjen filtrene dine her.</p>';
  }

  function renderSavedResume() {
    const resume = $('#saved-resume');
    const draft = validIds(savedIds(ownershipDraft().cars)).slice(0,comparisonLimit);
    const search = savedSearches(readList('searches-v1'))[0];
    const names = ids=>ids.map(id=>carTitle(byId.get(id))).join(' · ');
    const item = draft.length ? ['/eierkostnad/?biler='+draft.join(','),'Fortsett eierkostnaden',names(draft)] :
      compare.length ? ['/sammenlign/?biler='+compare.join(','),'Fortsett sammenligningen',names(compare)] :
      search ? ['/biler/?'+search.query,'Fortsett søket',search.label] : null;
    resume.hidden = !item;
    if (item) {
      const [href,title,description] = item;
      resume.setAttribute('href',href);
      $('strong',resume).textContent=title;
      $('small',resume).textContent=description;
    }
  }

  function stateUI() {
    if (route==='/biler/') showCatalogHeading($('#filters').elements.saved.checked);
    if (savedGrid) renderSavedResume();
    showSavedCounts(favorites.length,compare.length);
    for (const btn of all('[data-fav]')) btn.setAttribute('aria-pressed', favorites.includes(btn.dataset.fav));
    for (const btn of all('[data-compare]:not(#compare-options button)')) {
      const selected = compare.includes(btn.dataset.compare);
      btn.setAttribute('aria-pressed', selected);
      const label = $('[data-compare-label]',btn);
      const car = byId.get(btn.dataset.compare);
      if (label && car) {
        label.textContent = selected ? 'Valgt' : 'Sammenlign';
        const action = selected ? 'Valgt til sammenligning' : 'Sammenlign';
        btn.setAttribute('aria-label',action+' '+carTitle(car)+' '+car.trim);
      }
      if (btn.disabled && btn.closest('[data-winter-result]')) btn.disabled = false;
    }
    const tray = $('#compare-tray');
    tray.hidden = Boolean(onComparisonScreen || savedGrid || compare.length === 0);
    if (!tray.hidden) {
      const items = compare.map(id=>{
        const car=byId.get(id);
        const name=e(carTitle(car));
        const trim=e(car.trim);
        return `<span><span title="${name} · ${trim}">${name}<small>${trim}</small></span><button type="button" data-remove-compare="${id}" aria-label="Fjern ${name} ${trim}">${icon('close',16)}</button></span>`;
      });
      tray.innerHTML = '<div class="tray-items">'+items.join('')+'</div><a class="button dark small" href="/sammenlign/">Sammenlign ('+compare.length+')</a>';
    }
  }

  function setComparison(next) {
    compare = validIds(next).slice(0, comparisonLimit);
    keep('compare',compare);
    if (comparePage) {
      const url = new URL(location.href);
      url.searchParams.set('biler',compare.join(','));
      replaceURL(url);
    }
    compareRender?.();
    stateUI();
  }

  function handleCarAction(button) {
    if (!button) return;
    if (button.dataset.fav && byId.has(button.dataset.fav)) {
      const id = button.dataset.fav;
      const current = savedIds(readList('favorites'));
      const position = current.indexOf(id);
      const removing = position>=0;
      const next = removing ? current.filter(key=>key!==id) : [...current,id];
      if (!keep('favorites',next)) return toast('Nettleseren kunne ikke lagre endringen.');
      favorites = next;
      if (removing && savedGrid?.contains(button)) {
        const cardPosition = all('[data-fav]',savedGrid).indexOf(button);
        button.closest('.car-card').remove();
        updateSavedCars();
        renderOtherNotes();
        stateUI();
        const remaining = all('[data-fav]',savedGrid);
        (remaining[Math.min(cardPosition,remaining.length-1)] || $('#saved-cars-title')).focus();
      } else if ($('#filters')?.elements.saved.checked) {
        const position = all('#results-grid [data-fav]').indexOf(button);
        filterRender?.();
        if (position>=0) {
          const remaining = all('#results-grid [data-fav]');
          (remaining[Math.min(position,remaining.length-1)] || $('#results-count')).focus();
        }
      } else stateUI();
      const undo = removing ? {label:'Angre',run:()=>{
        const latest = savedIds(readList('favorites'));
        if (!latest.includes(id)) {
          const following = current.slice(position+1).find(key=>latest.includes(key));
          const preceding = current.slice(0,position).reverse().find(key=>latest.includes(key));
          const insertAt = following ? latest.indexOf(following) : preceding ? latest.indexOf(preceding)+1 : Math.min(position,latest.length);
          latest.splice(insertAt,0,id);
          if (!keep('favorites',latest)) return toast('Nettleseren kunne ikke gjenopprette favoritten.');
        }
        favorites = latest;
        if (savedGrid) renderSavedCars();
        if (filterRender) filterRender();
        else stateUI();
        ($(`button[data-fav="${id}"]`) || $('#saved-cars-title') || $('#results-count'))?.focus();
        toast('Favoritten er gjenopprettet.');
      }} : null;
      toast(removing ? 'Fjernet fra favoritter' : 'Lagt til i favoritter',undo);
    }
    if (button.dataset.compare && byId.has(button.dataset.compare)) {
      const id = button.dataset.compare;
      if (compare.includes(id)) {
        setComparison(compare.filter(key=>key!==id));
        if (!comparePage) toast('Fjernet fra sammenligningen');
        return;
      }
      if (compare.length >= comparisonLimit) return toast('Du kan sammenligne opptil tre biler.');
      setComparison([...compare,id]);
      if (comparePage) {
        const target = compare.length===comparisonLimit ? $('#compare-tabs [aria-selected="true"]') : $('#compare-search');
        target?.focus({preventScroll:true});
      } else {
        toast('Lagt til i sammenligningen ('+compare.length+' av '+comparisonLimit+')');
      }
    }
    if (button.dataset.removeCompare) {
      setComparison(compare.filter(id=>id!==button.dataset.removeCompare));
      if (comparePage) $('#compare-search').focus({preventScroll:true});
    }
  }
  document.addEventListener('click',event=>handleCarAction(event.target.closest('button')));

  const homeGrid = $('#featured-cars');
  if (homeGrid) {
    bindHomeSearch(data);
    const stamp = catalogViewStamp(data);
    if (!stamp || homeGrid.dataset.catalogStamp!==stamp) {
      homeGrid.innerHTML = listResults(data,{}).cars.slice(0,3).map((car,index)=>carCard(car,data,index===0)).join('');
      homeGrid.dataset.catalogStamp = stamp;
    }
  }

  bindVehiclePurchase($('.vehicle-page'),replaceURL);

  const form = $('#filters');
  if (form) {
    const grid = $('#results-grid');
    const more = $('#show-more');
    const tags = $('#filter-tags');
    const labels = {q:'Søk',brand:'Merke',china:'Kinesiske elbilmerker',price:'Makspris',priceMin:'Minstepris',range:'Min. elrekkevidde',winterRange:'Min. målt vinterrekkevidde',tow:'Min. tilhengervekt',seats:'Min. seter',boot:'Min. bagasjerom',saved:'Favoritter',offer:'Kampanje',rate:'Kampanjerente',verified:'Priser sjekket hos bilmerket',estimate:'Priser som må bekreftes',highlight:'Fremhev'};
    const filterToggle = $('#mobile-filter');
    const filterDialog = $('#filter-options');
    const desktopFilters = $('#desktop-filters');
    const mobileFilters = $('#mobile-filters');
    const filterOptions = $('.filter-options',form);
    const serviceFilter = $('#service-filter',filterOptions);
    for (const presets of all('.service-presets',serviceFilter)) presets.hidden=false;
    const quickFilters = $('#quick-filters');
    const resetButtons = all('[data-reset-options]');
    const shortcuts = all('[data-filter-name]',quickFilters);
    const showMatches = $('#apply-filters');
    const count = $('#results-count');
    const mobile = matchMedia('(max-width: 820px)');
    const showMatchesLabel = showMatches.querySelector('span');
    const modalSupported = typeof filterDialog.showModal === 'function';
    function placeFilters() {
      const focused = document.activeElement;
      const useDialog = modalSupported && mobile.matches;
      if (!useDialog && filterDialog.open) filterDialog.close();
      (useDialog ? mobileFilters : desktopFilters).append(filterOptions);
      filterToggle.hidden = !useDialog;
      $('.filter-head',form.closest('.filters')).hidden = useDialog;
      if (filterOptions.contains(focused)) {
        (useDialog ? filterToggle : focused).focus({preventScroll:true});
      }
    }
    placeFilters();
    mobile.addEventListener('change',placeFilters);
    filterToggle.addEventListener('click',()=>filterDialog.showModal());
    $('#close-filters').addEventListener('click',()=>filterDialog.close());
    form.addEventListener('invalid',event=>{
      if (!filterToggle.hidden && filterOptions.contains(event.target) && !filterDialog.open) filterDialog.showModal();
      const group = event.target.closest('details');
      if (group) group.open = true;
    },true);
    function focusResults() {
      if (form.elements.price.validity.customError && !form.elements.price.getClientRects().length) filterToggle.click();
      if (!form.reportValidity()) return;
      if (filterDialog.open) filterDialog.close();
      count.focus({preventScroll:true});
      count.scrollIntoView({block:'start'});
    }
    showMatches.addEventListener('click',focusResults);
    let limit = Math.max(pageSize,history.state?.catalogLimit || 0);
    let requestedPage = params.get('page');
    let offset = 0;
    let matches = [];
    const saveSearch=$('#save-search');
    const savedLink=$('#catalog-saved-link');
    const showVariants=$('#show-variants');
    let currentSearch = null;
    bindShortlist(grid);
    function renderCards(cars) {
      const notes=form.elements.saved.checked ? shortlistEntries() : null;
      const filters = catalogFilters(Object.fromEntries(new FormData(form)));
      const highlight = resultHighlight(filters);
      return cars.map(car=>carCard(car,data,false,'price',notes ? shortlistCard(car,notes[car.id]) : '',
        highlight,Boolean(filters.winterRange))).join('');
    }
    function filterLabel(key,val) {
      const service = serviceFilterLabel(key,val);
      if (service) return service;
      const field = form.elements[key];
      const value = field.tagName==='SELECT' ? field.selectedOptions[0].textContent :
        ['price','priceMin'].includes(key) ? nok(Number(val)) : ['range','winterRange'].includes(key) ? val+' km' : val;
      return field.type==='checkbox' ? labels[key] : labels[key] ? labels[key]+' '+value : value;
    }
    function refreshSavedSearches(filters) {
      const entries=savedSearches(readList('searches-v1'));
      const searchParams = new URLSearchParams(filters);
      if (filters.sort==='featured') searchParams.delete('sort');
      searchParams.sort();
      const keys=Object.keys(filters).filter(key=>!['sort','show','saved'].includes(key));
      currentSearch=keys.length && !filters.saved && !invalidPriceRange(filters) ? {query:searchParams.toString(),label:keys.map(key=>filterLabel(key,filters[key])).join(' · ')} : null;
      const saved=currentSearch && entries.some(item=>item.query===currentSearch.query);
      saveSearch.hidden=!currentSearch;
      saveSearch.disabled=Boolean(saved);
      saveSearch.textContent=saved?'Søk lagret':'Lagre søket';
      savedLink.hidden=!filters.saved && !entries.length;
      savedLink.setAttribute('href',filters.saved ? '/lagret/' : '/lagret/#lagrede-sok');
      savedLink.textContent = filters.saved ? 'Åpne Lagret' : 'Lagrede søk ('+entries.length+')';
    }
    saveSearch.addEventListener('click',()=>{
      if (!currentSearch || saveSearch.disabled || !form.reportValidity()) return;
      const entries=savedSearches(readList('searches-v1'));
      if (entries.some(entry=>entry.query===currentSearch.query)) return;
      if (entries.length>=12) return toast('Du har tolv lagrede søk. Fjern ett for å lagre et nytt.');
      if (!keep('searches-v1',[currentSearch,...entries])) return toast('Nettleseren kunne ikke lagre søket.');
      refreshSavedSearches(catalogFilters(Object.fromEntries(new FormData(form))));
      savedLink.focus();
      toast('Søket er lagret på denne enheten.');
    });
    form.elements.q.defaultValue = '';
    for (const field of form.elements) {
      const value = params.get(field.name);
      if (field.type === 'checkbox') field.checked = value === '1';
      if (value !== null && field.type !== 'checkbox') {
        if (field.tagName !== 'SELECT' || all('option',field).some(item=>item.value===value)) field.value = value;
      }
    }
    for (const group of all('.more-filters',filterOptions)) {
      group.open = all('select,input',group).some(field=>field.type==='checkbox'?field.checked:field.value);
    }
    function updatePagination() {
      const last = Math.min(offset+limit,matches.length);
      const remaining = matches.length-last;
      more.hidden = remaining===0;
      $('#catalog-progress').textContent = 'Viser '+(offset ? (offset+1)+'–'+last : last)+' av '+matches.length;
      more.querySelector('button span').textContent = 'Vis '+Math.min(pageSize,remaining)+' til';
    }
    filterRender = () => {
      const filters = catalogFilters(Object.fromEntries(new FormData(form)));
      syncServiceFilters(form,filters);
      const badPrice = invalidPriceRange(filters);
      form.elements.price.setCustomValidity(badPrice ? priceRangeError : '');
      form.elements.price.setAttribute('aria-invalid',String(badPrice));
      $('#price-range-error').hidden = !badPrice;
      const results = listResults(data,filters,favorites);
      matches = results.cars;
      const page = catalogPage(requestedPage,matches.length);
      offset = (page-1)*pageSize;
      const url = new URL(location.href);
      for (const field of form.elements) if (field.name) url.searchParams.delete(field.name);
      for (const [key,val] of Object.entries(filters)) if (key!=='sort' || val!=='featured') url.searchParams.set(key,val);
      url.searchParams.delete('page');
      if (page>1) url.searchParams.set('page',page);
      replaceURL(url,{...history.state,catalogLimit:limit});
      count.textContent = badPrice ? 'Sjekk prisintervallet' : resultCount(results);
      $('#results-description').textContent = badPrice ? priceRangeError : resultDescription(filters);
      showVariants.hidden = !results.byModel || results.variantCount<=results.modelCount;
      showVariants.textContent = 'Vis alle '+results.variantCount+' varianter';
      showMatchesLabel.textContent = badPrice ? 'Sjekk prisintervallet' : matches.length ? 'Vis '+resultCount(results) : 'Se søkeresultat';
      const displayOptions=['q','sort','show','highlight'];
      const filterCount=Object.keys(filters).filter(key=>!displayOptions.includes(key)).length;
      filterToggle.querySelector('span').textContent = 'Filtre'+(filterCount ? ' ('+filterCount+')' : '');
      for (const button of resetButtons) button.hidden=filterCount===0;
      const activeShortcuts = new Set();
      for (const button of shortcuts) {
        const name = button.dataset.filterName;
        const active = filters[name]===button.dataset.filterValue;
        button.setAttribute('aria-pressed',String(active));
        if (active) activeShortcuts.add(name);
      }
      if (badPrice) grid.replaceChildren();
      else if (matches.length) grid.innerHTML = renderCards(matches.slice(offset,offset+limit));
      else if (filters.saved && !favorites.length) grid.innerHTML = empty('Ingen lagrede biler ennå','Trykk på hjertet ved en bil for å lagre den her.', '<a class="button dark small" href="/biler/">Finn biler</a>');
      else if (hasServiceFilters(filters)) grid.innerHTML = empty('Ingen treff med disse kravene','Prøv et kortere intervall eller en annen serviceplan.',
        '<button type="button" class="button light small" data-edit-service>Juster servicefilteret</button>');
      else grid.innerHTML = empty('Ingen treff', 'Prøv et annet søk eller fjern et filter.', '<button type="reset" class="button light small" form="filters">Nullstill søket</button>');
      updatePagination();
      tags.innerHTML = Object.entries(filters).filter(([key])=>!displayOptions.includes(key)&&!activeShortcuts.has(key)).map(([key,val])=>{
        const label=filterLabel(key,val);
        return '<button type="button" data-clear="'+key+'" aria-label="Fjern filter '+e(label)+'">'+e(label)+icon('close',13)+'</button>';
      }).join('');
      refreshSavedSearches(filters);
      stateUI();
    };
    function changed() {
      limit = pageSize;
      requestedPage = null;
      filterRender();
    }
    showVariants.addEventListener('click',()=>{
      form.elements.show.value='variants';
      changed();
      count.focus({preventScroll:true});
    });
    function clearField(field) {
      if (field.type==='checkbox') field.checked = false;
      else field.value = field.name==='sort' ? 'featured' : '';
    }
    const liveFields = ['q','price','priceMin','range','winterRange','serviceMonths','serviceKm'];
    serviceFilter.addEventListener('click',event=>{
      const button = event.target.closest('[data-service-value]');
      if (!button) return;
      toggleServicePreset(form,button);
      changed();
    });
    grid.addEventListener('click',event=>{
      if (!event.target.closest('[data-edit-service]')) return;
      if (!filterToggle.hidden && !filterDialog.open) filterDialog.showModal();
      serviceFilter.open = true;
      $('summary',serviceFilter).focus();
    });
    form.addEventListener('input',event=>{ if (liveFields.includes(event.target.name)) changed(); });
    document.addEventListener('change',event=>{if (event.target.form === form && !liveFields.includes(event.target.name)) changed();});
    form.addEventListener('submit',event=>{event.preventDefault();changed();focusResults();});
    form.elements.q.addEventListener('keydown',event=>{
      if (event.key!=='Enter' || event.isComposing) return;
      event.preventDefault();
      focusResults();
    });
    form.addEventListener('reset',event=>{
      event.preventDefault();
      for (const field of form.elements) if (field.name) clearField(field);
      changed();
    });
    for (const button of resetButtons) {
      button.addEventListener('click',()=>{
        for (const field of all('input,select',filterOptions)) clearField(field);
        changed();
        (filterDialog.open ? showMatches : form.elements.q).focus({preventScroll:true});
      });
    }
    quickFilters.hidden = false;
    quickFilters.addEventListener('click',event=>{
      const button = event.target.closest('[data-filter-name]');
      if (!button) return;
      const field = form.elements[button.dataset.filterName];
      const active = button.getAttribute('aria-pressed')==='true';
      if (active) clearField(field);
      else if (field.type==='checkbox') field.checked = true;
      else field.value = button.dataset.filterValue;
      changed();
    });
    tags.addEventListener('click',event=>{
      const key=event.target.closest('[data-clear]')?.dataset.clear;
      if (!key) return;
      clearField(form.elements[key]);
      changed();
      (tags.querySelector('button') || form.elements.q).focus({preventScroll:true});
    });
    more.addEventListener('click',()=>{
      const previous = limit;
      limit+=pageSize;
      grid.insertAdjacentHTML('beforeend',renderCards(matches.slice(offset+previous,offset+limit)));
      updatePagination();
      replaceURL(location.href,{...history.state,catalogLimit:limit});
      stateUI();
      grid.children[previous]?.querySelector('h3 a').focus({preventScroll:true});
      grid.children[previous]?.scrollIntoView({block:'start'});
    });
    filterRender();
    for (const fallback of all('[data-catalog-fallback]')) {
      if (fallback.contains(document.activeElement)) count.focus({preventScroll:true});
      fallback.hidden = true;
    }
  }

  const offerTabs = $('#offer-tabs');
  if (offerTabs) {
    const savedOnly = $('#offer-saved');
    const sort = $('#offer-sort');
    const buttons = all('button',offerTabs);
    let kind = '';
    function renderCampaigns() {
      const saved = savedIds(readList('favorites'));
      const active = data.offers.filter(offer=>isActive(offer) && (!kind || offer.kind===kind) && (!savedOnly.checked || saved.includes(offer.car)));
      if (sort.value==='expiry') active.sort((a,b)=>a.end.localeCompare(b.end));
      $('#offer-count').textContent = active.length + (active.length===1 ? ' aktivt tilbud for en bilvariant' : ' aktive tilbud fordelt på bilvarianter');
      $('#offer-list').innerHTML = active.length ? campaignList(active,byId,data.offers)
        : savedOnly.checked && !saved.length ? empty('Du har ingen lagrede biler','Lagre varianter du vurderer for å se kampanjene deres her.', '<a class="button light small" href="/biler/">Finn biler</a>')
        : savedOnly.checked ? empty('Ingen tilbud for lagrede biler','Velg en annen tilbudstype eller vis kampanjer for alle biler.')
        : empty('Ingen aktive tilbud','Velg en annen tilbudstype eller sjekk biloversikten.');
    }
    for (const button of buttons) button.addEventListener('click',()=>{
      kind = button.dataset.offerKind;
      for (const option of buttons) option.setAttribute('aria-pressed',String(option===button));
      renderCampaigns();
    });
    savedOnly.addEventListener('change',renderCampaigns);
    sort.addEventListener('change',renderCampaigns);
    window.addEventListener('pageshow',event=>{ if (event.persisted) renderCampaigns(); });
    window.addEventListener('storage',event=>{ if (savedOnly.checked && event.key==='bilguide:favorites') renderCampaigns(); });
    $('#campaign-controls').hidden = false;
    renderCampaigns();
  }

  if (comparePage) {
    const box = $('#compare-search');
    const controls = $('#compare-controls');
    const selection = $('#compare-cars');
    const cancel = $('#compare-cancel');
    const share = $('#compare-share');
    const table = $('#compare-table');
    const overview = $('#compare-overview');
    const options = $('#compare-options');
    const differences = $('#compare-differences');
    const tabList = $('#compare-tabs');
    const tabs = all('[role="tab"]',tabList);
    const shortcuts = $('#compare-shortcuts');
    const themeButtons = all('[data-compare-tab]',shortcuts);
    const winterPanel = $('#compare-winter');
    const garagePanel = $('#compare-garage');
    const garage = { length:'', width:'' };
    let activeTab = tabs[0];
    let replacing = '';
    function activateTab(tab) {
      activeTab = tab || tabs[0];
      for (const button of tabs) {
        const selected = button===tab;
        button.setAttribute('aria-selected',selected);
        button.tabIndex=selected ? 0 : -1;
        document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
      }
    }
    tabList.addEventListener('click',event=>{
      const tab=event.target.closest('[role="tab"]');
      if (tab) activateTab(tab);
    });
    shortcuts.addEventListener('click',event=>{
      const button = event.target.closest('[data-compare-tab]');
      if (!button) return;
      const tab = document.getElementById(button.dataset.compareTab);
      if (tab.hidden) return;
      activateTab(tab);
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.focus({preventScroll:true});
      panel.scrollIntoView({block:'start'});
    });
    tabList.addEventListener('keydown',event=>{
      const available=tabs.filter(tab=>!tab.hidden);
      const current=available.indexOf(event.target);
      const last=available.length-1;
      const next={ArrowLeft:current===0?last:current-1,ArrowRight:current===last?0:current+1,Home:0,End:last};
      if (current<0 || !Object.hasOwn(next,event.key)) return;
      event.preventDefault();
      const tab=available[next[event.key]];
      activateTab(tab);
      tab.focus();
    });
    function updateGarage() {
      const space = Object.fromEntries(all('[data-garage-field]',garagePanel).map(input=>[
        input.dataset.garageField,input.validity.valid ? input.valueAsNumber : NaN
      ]));
      for (const result of all('[data-garage-car]',garagePanel)) {
        const {length,width}=garageClearance(byId.get(result.dataset.garageCar),space);
        const label = (value, axis, obstacle) => value==null ? axis+' ikke oppgitt'
          : value<0 ? measure(-value,'cm')+' for '+obstacle
          : measure(value,'cm')+' klaring i '+axis.toLowerCase();
        const lines = [
          Number.isFinite(space.length) && label(length,'Lengden','lang'),
          Number.isFinite(space.width) && label(width,'Bredden','bred')
        ].filter(Boolean);
        result.textContent=lines.join(' · ');
        result.classList.toggle('too-small',length<0 || width<0);
      }
    }
    garagePanel.addEventListener('input',event=>{
      const field=event.target.dataset.garageField;
      if (!field) return;
      garage[field]=event.target.value;
      updateGarage();
    });
    differences.checked = params.get('forskjeller')==='1';
    differences.addEventListener('change',()=>{
      const url=new URL(location.href);
      if (differences.checked) url.searchParams.set('forskjeller','1');
      else url.searchParams.delete('forskjeller');
      replaceURL(url);
      compareRender();
      stateUI();
    });
    function choices() {
      const q=box.value.trim();
      if (controls.hidden || !q && compare.length && !replacing) {
        options.replaceChildren();
        return;
      }
      const saved=favorites.map(id=>byId.get(id)).filter(car=>car && !compare.includes(car.id));
      const suggestions = q ? findCars(data,{q}) : saved.length ? saved : listResults(data,{}).cars;
      const available=suggestions.filter(c=>!compare.includes(c.id));
      const heading=q ? (available.length>6?'Viser seks treff. Skriv mer for å avgrense søket.':'') :
        saved.length?'Legg til fra lagrede biler':'Prøv en av disse modellene';
      options.innerHTML = (heading?'<h2>'+heading+'</h2>':'')+
        (available.slice(0,q?6:3).map(car=>{
          const price=marketPrice(car,data.offers);
          return `<button type="button" data-compare="${car.id}">${car.image?carImage(car,'thumb',false,true):''}
            <span><span class="visually-hidden">Legg til </span><strong>${e(carTitle(car))}</strong><small>${e(car.trim)}</small>
            ${price.value==null?'Pris avventes':nok(price.value)}${price.value!=null && !price.verified?' · Må bekreftes':''}</span>
            ${icon('plus',18)}</button>`;
      }).join('') || '<p>Ingen flere treff. Prøv en annen modell.</p>');
    }
    box.addEventListener('input',choices);
    box.addEventListener('keydown',event=>{
      if (!['Enter','ArrowDown'].includes(event.key) || event.isComposing) return;
      event.preventDefault();
      options.querySelector('button')?.focus();
    });
    selection.addEventListener('click',event=>{
      const button=event.target.closest('[data-replace-compare]');
      if (!button) return;
      replacing=button.dataset.replaceCompare;
      box.value='';
      updatePicker();
      box.focus();
    });
    cancel.addEventListener('click',()=>{
      const button=selection.querySelector('[data-replace-compare="'+CSS.escape(replacing)+'"]');
      replacing='';
      box.value='';
      updatePicker();
      button?.focus();
    });
    options.addEventListener('click',event=>{
      const button=event.target.closest('[data-compare]');
      if (!button) return;
      box.value='';
      if (!replacing) return;
      event.stopPropagation();
      const id=button.dataset.compare;
      const next=compare.map(current=>current===replacing?id:current);
      replacing='';
      setComparison(next);
      selection.querySelector('[data-replace-compare="'+CSS.escape(id)+'"]')?.focus();
      toast('Bilvarianten er byttet');
    });
    share.addEventListener('click',async ()=>{
      const url = new URL(location.href);
      url.searchParams.set('biler',compare.join(','));
      if (differences.checked) url.searchParams.set('forskjeller','1');
      try { await navigator.clipboard.writeText(url.href); toast('Lenken er kopiert'); }
      catch { window.prompt('Kopier lenken til sammenligningen',url.href); }
    });
    function updatePicker() {
      const car = byId.get(replacing);
      controls.hidden = !car && compare.length>=comparisonLimit;
      cancel.hidden = !car;
      $('#compare-search-label').textContent = car ? 'Bytt '+carTitle(car)+' · '+car.trim : 'Legg til bilvariant';
      if (controls.hidden) box.value='';
      choices();
    }
    compareRender = () => {
      if (!compare.includes(replacing)) replacing='';
      updatePicker();
      const chosen = compare.map(id=>byId.get(id));
      $('#compare-selection').hidden = !chosen.length;
      share.hidden = !chosen.length;
      $('#compare-status').textContent = chosen.length ? chosen.length+' av '+comparisonLimit+' valgte bilvarianter' : 'Velg opptil tre varianter for å se hva som skiller dem.';
      selection.innerHTML = chosen.map(car=>`<li>
        <div class="compare-car-name"><a class="text-link" href="${carHref(car.id)}">${e(carTitle(car))}</a><span>${e(car.trim)}</span></div>
        <button class="plain compare-swap" type="button" data-replace-compare="${e(car.id)}" aria-label="Bytt ${e(carTitle(car)+' '+car.trim)}">Bytt</button>
        <button class="icon-button light" type="button" data-remove-compare="${e(car.id)}" aria-label="Fjern ${e(carTitle(car)+' '+car.trim)}">${icon('close',17)}</button>
      </li>`).join('');
      const costLink = $('#compare-cost-link');
      costLink.innerHTML = (chosen.length===1 ? 'Beregn eierkostnad' : 'Sammenlign eierkostnad')+' '+icon('arrow',16);
      costLink.href = '/eierkostnad/?biler='+compare.join(',');
      differences.closest('label').hidden = chosen.length < 2;
      const prices=new Map(chosen.map(car=>[car.id,marketPrice(car,data.offers)]));
      const openedWinter = all('.winter-car details[open]',winterPanel).map(details=>details.closest('.winter-car').dataset.winterCar+':'+details.className);
      overview.innerHTML = comparisonOverview(chosen,prices);
      winterPanel.innerHTML = winterComparison(chosen)+comparisonRoute(chosen)+
        '<a href="/vintertest/" class="text-link compare-all-tests">Se alle vintertester '+icon('arrow',16)+'</a>';
      for (const details of all('.winter-car details',winterPanel)) {
        details.open=openedWinter.includes(details.closest('.winter-car').dataset.winterCar+':'+details.className);
      }
      garagePanel.innerHTML = comparisonDimensions(chosen);
      for (const input of all('[data-garage-field]',garagePanel)) input.value=garage[input.dataset.garageField];
      updateGarage();
      $('#tab-winter').hidden = !chosen.some(car=>car.fuel==='Elbil');
      $('#tab-garage').hidden = !garagePanel.childElementCount;
      tabList.hidden = !chosen.length;
      for (const button of themeButtons) button.hidden = document.getElementById(button.dataset.compareTab).hidden;
      shortcuts.hidden = themeButtons.every(button=>button.hidden);
      activateTab(chosen.length ? activeTab.hidden ? tabs[0] : activeTab : null);
      if (!chosen.length) { table.replaceChildren(); return; }
      const row = (label,render,className='',source=()=>null) => {
        const values = chosen.map(render);
        if (chosen.length>1 && differences.checked && new Set(values).size===1) return '';
        const cells = values.map((value,index)=>{
          const href=source(chosen[index]);
          return '<td role="cell">'+e(value)+(href?'<br>'+external(href,'Kilde'):'')+'</td>';
        });
        return '<tr role="row"'+(className?' class="'+className+'"':'')+'><th scope="row" role="rowheader">'+e(label)+'</th>'+cells.join('')+'</tr>';
      };
      const header = chosen.map(c=>'<th scope="col" role="columnheader">'+e(carTitle(c))+'<span class="trim">'+e(c.trim)+'</span></th>').join('');
      const rates = car => data.offers.filter(offer=>offer.car===car.id && offer.kind==='Rente' && isActive(offer))
        .map(offer=>pct(offer.rate)+' i '+offer.months+' mnd.').join(' · ') || 'Ingen registrert';
      const mainKeys = ['range','drive','seats','boot','tow','chargeMinutes'];
      const highlights = mainKeys.map(key=>specs.find(spec=>spec.key===key));
      const remaining = specs.filter(spec=>!mainKeys.includes(spec.key) && spec.group!=='Service');
      const section = (label,rows) => rows ? '<tr class="table-group" role="row"><th scope="colgroup" role="columnheader" colspan="'+(chosen.length+1)+'">'+label+'</th></tr>'+rows : '';
      const specRows = items=>items.map(spec=>row(spec.label,car=>specValue(car,spec),'',
        spec.key==='chargeMinutes' ? car=>car.chargeTimeSource : undefined)).join('');
      const sections = [...new Set(remaining.map(s=>s.group))].map(group=>
        section(e(group),specRows(remaining.filter(spec=>spec.group===group)))
      ).join('');
      const equipment = new Map(chosen.flatMap(car=>(car.equipment||[]).map(item=>[item.id,item.label])));
      const equipmentRows = [...equipment].map(([id,label])=>row(label,car=>{
        const item = car.equipment?.find(entry=>entry.id===id);
        if (!item) return 'Ikke kartlagt';
        if (item.status==='standard') return 'Inkludert';
        if (item.status==='unavailable') return 'Ikke tilgjengelig';
        return item.price==null?'Tilvalg · pris hos forhandler':'Tilvalg · '+nok(item.price);
      })).join('');
      const mainRows = row('Pris',car=>nok(prices.get(car.id).value),'compare-price')+row('Prisstatus',car=>priceStatus(prices.get(car.id)))+
        row('Serviceintervall',serviceComparisonLabel,'compare-service',car=>car.serviceSource)+specRows(highlights);
      const offers = row('Pristype',car=>prices.get(car.id).label)+
        row('Siste kildekontroll',car=>dateLabel(prices.get(car.id).checked),'',car=>prices.get(car.id).source)
        +row('Kampanjerente (nominell)',rates)+row('Aktive kampanjer',car=>carOffers(data,car.id).length);
      const detailRows = section('Pris og kampanjer',offers)+section('Utstyr',equipmentRows)+sections;
      const tableMarkup = (caption, rows) => '<div class="compare-spec-table" data-cars="'+chosen.length+'"><table role="table"><caption class="visually-hidden">'+caption+'</caption><thead role="rowgroup"><tr role="row"><td role="cell" class="compare-table-corner"></td>'+header+'</tr></thead><tbody role="rowgroup">'+rows+'</tbody></table></div>';
      const detailsOpen=table.querySelector('.compare-spec-details')?.open;
      table.innerHTML = tableMarkup('Nøkkeltall for valgte varianter', mainRows ||
        '<tr role="row" class="compare-no-differences"><td role="cell" colspan="'+(chosen.length+1)+'">Ingen forskjeller blant nøkkeltallene.</td></tr>')+
        (detailRows ? '<details class="disclosure compare-spec-details"'+(detailsOpen?' open':'')+'><summary>Flere spesifikasjoner og vilkår</summary>'+
          tableMarkup('Utstyr, kampanjevilkår og øvrige spesifikasjoner',detailRows)+'</details>' : '');
    };
    compareRender();
  }
  bindFinance(data,byId,params);
  bindPurchase(data,params,compare,replaceURL,stateUI);
  if (savedGrid) {
    renderSavedCars();
    renderSavedSearches();
    $('#saved-workspace').hidden=false;
    if (location.hash==='#lagrede-sok') $('#lagrede-sok').scrollIntoView();
    bindShortlist($('#saved-workspace'));
    savedSearchList.addEventListener('click',event=>{
      const button=event.target.closest('[data-remove-saved-search]');
      if (!button) return;
      const position=all('button',savedSearchList).indexOf(button);
      const entries=savedSearches(readList('searches-v1')).filter(entry=>entry.query!==button.dataset.removeSavedSearch);
      if (!keep('searches-v1',entries)) return toast('Nettleseren kunne ikke fjerne søket.');
      renderSavedSearches();
      renderSavedResume();
      const remaining=all('button',savedSearchList);
      (remaining[Math.min(position,remaining.length-1)] || $('#saved-search-title')).focus();
      toast('Søket er fjernet.');
    });
    const file = $('#backup-file');
    const status = $('#backup-status');
    const snapshot = ()=>({favorites:readList('favorites'),compare:readList('compare'),searches:readList('searches-v1'),
      notes:shortlistEntries(),quotes:readList('mobile-quotes-v1'),priceWatches:readList('mobile-price-watches-v1')});
    $('#backup-export').addEventListener('click',()=>{
      const text = JSON.stringify(createBackup(snapshot(),$('#backup-private').checked));
      if (new TextEncoder().encode(text).length > backupLimit) { status.textContent='Kopien er større enn 1 MB.'; return; }
      downloadBackup(text);
      status.textContent='Sikkerhetskopien er klar.';
    });
    $('#backup-import').addEventListener('click',()=>file.click());
    file.addEventListener('change',async()=>{
      const selected = file.files[0];
      file.value = '';
      if (!selected) return;
      try {
        if (selected.size > backupLimit) throw new Error('Filen er større enn 1 MB.');
        const incoming = parseBackup(await selected.text());
        const merged = mergeBackup(snapshot(),incoming);
        const updates = {favorites:merged.favorites,compare:merged.compare,'searches-v1':merged.searches,
          'shortlist-v1':merged.notes,'mobile-quotes-v1':merged.quotes,'mobile-price-watches-v1':merged.priceWatches};
        const original = Object.keys(updates).map(key=>[key,localStorage.getItem('bilguide:'+key)]);
        try {
          for (const [key,value] of Object.entries(updates)) {
            if (!keep(key,value)) throw new Error('Nettleseren kunne ikke lagre kopien.');
          }
        } catch (error) {
          for (const [key,value] of original) {
            if (value === null) localStorage.removeItem('bilguide:'+key);
            else localStorage.setItem('bilguide:'+key,value);
          }
          throw error;
        }
        favorites = merged.favorites;
        compare = validIds(merged.compare);
        renderSavedCars();
        renderSavedSearches();
        stateUI();
        status.textContent='Kopien er lagt til.' +(merged.overflow?' Ekstra sammenligningsbiler ligger i Lagret.':'') +
          (merged.conflicts?' Lokale notater og tilbud ble beholdt der de var forskjellige.':'');
      } catch (error) {
        status.textContent=error instanceof SyntaxError ? 'Kunne ikke lese sikkerhetskopien.' : error.message;
      }
    });
  }
  window.addEventListener('pageshow',event=>{
    if (!event.persisted) return;
    const nextFavorites = savedIds(readList('favorites'));
    const changed = favorites.join(',')!==nextFavorites.join(',');
    favorites = nextFavorites;
    if (!comparePage) compare = validIds(readList('compare')).slice(0,comparisonLimit);
    if (savedGrid) {
      if (changed) renderSavedCars();
      else renderOtherNotes();
      renderSavedSearches();
    }
    if (form) filterRender();
    else stateUI();
  });
  stateUI();
  return handleCarAction;
}

const offline = document.getElementById('offline-catalog');
const catalog = offline ? Promise.resolve(JSON.parse(offline.textContent)) : fetch('/api/v1/catalog.json').then(response=>{
  if (!response.ok) throw new Error('Catalog failed to load');
  return response.json();
});
export const appReady = catalog.then(bind).catch(()=>{
  const indicator=$('#catalog-status');
  indicator.innerHTML='Bildata kunne ikke lastes. <button class="plain" type="button">Prøv igjen</button>';
  indicator.hidden=false;
  indicator.querySelector('button').addEventListener('click',()=>location.reload());
});
