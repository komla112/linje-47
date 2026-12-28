import { carHref, carOffers, carTitle, catalogFilters, comparisonLimit, dateLabel, findCars, garageClearance, isActive, listResults, marketPrice, measure, normalize, nok, pageSize, pct, priceStatus } from './core.js';
import { articleCard, campaignList, carCard, carDetail, carImage, comparisonDimensions, comparisonOverview, comparisonRoute, esc, external, icon, purchaseSummary, publishedArticles, resultCount, resultDescription, specValue, winterComparison } from './view.js';
import { specs } from './specs.js';
import { bindPurchase, bindShortlist, shortlistCard, shortlistEntries } from './purchase-app.js';
import { bindFinance } from './finance-app.js';
import { purchaseSelection } from './purchase.js';
import { backupLimit, createBackup, downloadBackup, mergeBackup, parseBackup, savedIds } from './journey-backup.js';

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
  document.title = title+' · Bilkjøpsguide';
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
const siteMenu = $('#site-menu');
if (typeof siteMenu?.showModal==='function') {
  let opener;
  for (const button of all('[data-open-menu]')) {
    button.hidden = false;
    button.addEventListener('click',()=>{
      opener = button;
      siteMenu.showModal();
    });
  }
  $('#close-menu').addEventListener('click',()=>siteMenu.close());
  siteMenu.addEventListener('click',event=>{
    if (event.target===siteMenu || event.target.closest('a')) siteMenu.close();
  });
  siteMenu.addEventListener('close',()=>{
    if (opener?.getClientRects().length) opener.focus({preventScroll:true});
  });
  matchMedia('(min-width:1001px)').addEventListener('change',event=>{
    if (event.matches && siteMenu.open) siteMenu.close();
  });
}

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
}

function read(key) {
  try { const data = JSON.parse(localStorage.getItem('bilguide:' + key)); return Array.isArray(data) ? data : []; }
  catch { return []; }
}

function keep(key, value) {
  try { localStorage.setItem('bilguide:' + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3600);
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
  let favorites = savedIds(read('favorites'));
  let compare = validIds(explicitComparison ? params.get('biler').split(',') : read('compare')).slice(0, comparisonLimit);
  let filterRender = null;
  let compareRender = null;

  function stateUI() {
    if (route==='/biler/') {
      const savedOnly = $('#filters')?.elements.saved.checked;
      showCatalogHeading(savedOnly);
      $('#saved-backup').hidden = !savedOnly;
      for (const link of all('.mobile-dock a, .site-menu a, .header .nav a, .saved-nav')) {
        const href=link.getAttribute('href');
        if (href==='/biler/' || href==='/biler/?saved=1') {
          if (href===(savedOnly?'/biler/?saved=1':'/biler/')) link.setAttribute('aria-current','page');
          else link.removeAttribute('aria-current');
        }
      }
    }
    for (const [selector,items] of [['#dock-heart',favorites],['#dock-compare',compare]]) {
      const badge = $(selector);
      badge.hidden = !items.length;
      badge.textContent = items.length;
    }
    const favCount = $('#fav-count');
    favCount.hidden = !favorites.length;
    favCount.textContent = favorites.length;
    const count = $('#compare-count');
    count.hidden = !compare.length;
    count.textContent = compare.length;
    for (const btn of all('[data-fav]')) btn.setAttribute('aria-pressed', favorites.includes(btn.dataset.fav));
    for (const btn of all('[data-compare]:not(#compare-options button)')) {
      const selected = compare.includes(btn.dataset.compare);
      btn.setAttribute('aria-pressed', selected);
      const label = $('[data-compare-label]',btn);
      if (label) label.textContent = selected ? 'Valgt' : 'Sammenlign';
      if (btn.disabled && btn.closest('[data-winter-result]')) btn.disabled = false;
    }
    const tray = $('#compare-tray');
    tray.hidden = onComparisonScreen || compare.length === 0;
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

  document.addEventListener('click',event=>{
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.fav && byId.has(button.dataset.fav)) {
      const id = button.dataset.fav;
      favorites = favorites.includes(id) ? favorites.filter(key=>key!==id) : [...favorites,id];
      keep('favorites',favorites);
      if ($('#filters')?.elements.saved.checked) {
        const position = all('#results-grid [data-fav]').indexOf(button);
        filterRender?.();
        if (position>=0) {
          const remaining = all('#results-grid [data-fav]');
          (remaining[Math.min(position,remaining.length-1)] || $('#results-count')).focus();
        }
      } else stateUI();
      toast(favorites.includes(id) ? 'Lagt til i favoritter' : 'Fjernet fra favoritter');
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
  });

  const homeGrid = $('#featured-cars');
  if (homeGrid) {
    bindHomeSearch(data);
    homeGrid.innerHTML = listResults(data,{}).cars.slice(0,3).map((car,index)=>carCard(car,data,index===0)).join('');
  }

  const vehicle = route.match(/^\/biler\/([a-z0-9-]+)\/$/)?.[1];
  if (vehicle && byId.has(vehicle)) {
    const car = byId.get(vehicle);
    $('#hovedinnhold').innerHTML = carDetail(car,data);
    const purchaseForm = $('#car-purchase');
    const selection = purchaseSelection(car,params);
    const price = marketPrice(car,data.offers);
    const rates = carOffers(data,car.id).filter(offer=>offer.kind==='Rente');
    const rate = rates.find(offer=>offer.verified) || rates[0];
    for (const input of purchaseForm.elements) {
      if (input.tagName!=='INPUT') continue;
      input.disabled = false;
      if (input.type==='checkbox') input.checked = selection.equipment.some(item=>item.id===input.value);
    }
    purchaseForm.elements.tillegg.value = selection.additional??'';
    purchaseForm.elements.levering.value = selection.delivery??'';
    purchaseForm.querySelector('details').open = selection.additional!=null || selection.delivery!=null;

    function renderPurchase() {
      const current = purchaseSelection(car,new FormData(purchaseForm));
      $('#purchase-summary').innerHTML = purchaseSummary(car,price,rate,current);
      const url = new URL(location.href);
      for (const name of ['utstyr','tillegg','levering']) url.searchParams.delete(name);
      for (const item of current.equipment) url.searchParams.append('utstyr',item.id);
      if (current.additional!=null) url.searchParams.set('tillegg',current.additional);
      if (current.delivery!=null) url.searchParams.set('levering',current.delivery);
      if (url.href!==location.href) replaceURL(url);
    }
    purchaseForm.addEventListener('submit',event=>event.preventDefault());
    document.addEventListener('input',event=>{
      if (event.target.form!==purchaseForm) return;
      const invalid = !purchaseForm.checkValidity();
      $('#purchase-input-hint').hidden = !invalid;
      if (!invalid) renderPurchase();
    });
    renderPurchase();
  }

  const form = $('#filters');
  if (form) {
    const grid = $('#results-grid');
    const more = $('#show-more');
    const tags = $('#filter-tags');
    const labels = {q:'Søk',brand:'Merke',china:'Kinesiske elbilmerker',price:'Makspris',range:'Min. elrekkevidde',tow:'Min. tilhengervekt',seats:'Min. seter',boot:'Min. bagasjerom',saved:'Favoritter',offer:'Kampanje',rate:'Kampanjerente',verified:'Priser sjekket hos bilmerket',estimate:'Priser som må bekreftes',highlight:'Fremhev'};
    const filterToggle = $('#mobile-filter');
    const filterDialog = $('#filter-options');
    const desktopFilters = $('#desktop-filters');
    const mobileFilters = $('#mobile-filters');
    const filterOptions = $('.filter-options',form);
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
      if (!form.reportValidity()) return;
      if (filterDialog.open) filterDialog.close();
      count.focus({preventScroll:true});
      count.scrollIntoView({block:'start'});
    }
    showMatches.addEventListener('click',focusResults);
    let limit = Math.max(pageSize,history.state?.catalogLimit || 0);
    let matches = [];
    const saveSearch=$('#save-search');
    const savedList=$('#saved-search-list');
    const showVariants=$('#show-variants');
    let currentSearch = null;
    bindShortlist(grid);
    function renderCards(cars) {
      const notes=form.elements.saved.checked ? shortlistEntries() : null;
      return cars.map(car=>carCard(car,data,false,'price',notes ? shortlistCard(car,notes[car.id]) : '',form.elements.highlight.value)).join('');
    }
    function filterLabel(key,val) {
      const field = form.elements[key];
      const value = field.tagName==='SELECT' ? field.selectedOptions[0].textContent : key==='price' ? nok(Number(val)) : key==='range' ? val+' km' : val;
      return field.type==='checkbox' ? labels[key] : labels[key] ? labels[key]+' '+value : value;
    }
    function refreshSavedSearches(filters) {
      const entries=read('searches-v1');
      const searchParams = new URLSearchParams(filters);
      if (filters.sort==='featured') searchParams.delete('sort');
      searchParams.sort();
      const keys=Object.keys(filters).filter(key=>!['sort','show','saved'].includes(key));
      currentSearch=keys.length && !filters.saved ? {query:searchParams.toString(),label:keys.map(key=>filterLabel(key,filters[key])).join(' · ')} : null;
      const saved=currentSearch && entries.some(item=>item.query===currentSearch.query);
      saveSearch.hidden=!currentSearch;
      saveSearch.disabled=Boolean(saved);
      saveSearch.textContent=saved?'Søk lagret':'Lagre søket';
      savedList.hidden=entries.length===0;
      savedList.querySelector('summary').textContent='Lagrede søk ('+entries.length+')';
      savedList.querySelector('ul').innerHTML=entries.map((entry,index)=>{
        const query=new URLSearchParams(catalogFilters(Object.fromEntries(new URLSearchParams(entry.query))));
        return '<li><a class="text-link" href="/biler/?'+e(query.toString())+'">'+e(entry.label)+'</a><button type="button" class="icon-button light" data-remove-saved-search="'+index+'" aria-label="Fjern søket '+e(entry.label)+'">'+icon('close',16)+'</button></li>';
      }).join('');
    }
    saveSearch.addEventListener('click',()=>{
      if (!currentSearch || saveSearch.disabled || !form.reportValidity()) return;
      const entries=read('searches-v1');
      if (entries.some(entry=>entry.query===currentSearch.query)) return;
      if (entries.length>=12) return toast('Du har tolv lagrede søk. Fjern ett for å lagre et nytt.');
      if (!keep('searches-v1',[currentSearch,...entries])) return toast('Nettleseren kunne ikke lagre søket.');
      refreshSavedSearches(catalogFilters(Object.fromEntries(new FormData(form))));
      savedList.open=true;
      savedList.querySelector('summary').focus();
      toast('Søket er lagret på denne enheten.');
    });
    savedList.addEventListener('click',event=>{
      const button=event.target.closest('[data-remove-saved-search]');
      if (!button) return;
      const entries=read('searches-v1').filter((_,index)=>index!==Number(button.dataset.removeSavedSearch));
      if (!keep('searches-v1',entries)) return toast('Nettleseren kunne ikke fjerne søket.');
      refreshSavedSearches(catalogFilters(Object.fromEntries(new FormData(form))));
      (entries.length ? savedList.querySelector('summary') : saveSearch.hidden ? form.elements.q : saveSearch).focus();
      toast('Søket er fjernet.');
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
      const remaining = Math.max(0,matches.length-limit);
      more.hidden = remaining===0;
      $('#catalog-progress').textContent = 'Viser '+Math.min(limit,matches.length)+' av '+matches.length;
      more.querySelector('button span').textContent = 'Vis '+Math.min(pageSize,remaining)+' til';
    }
    filterRender = () => {
      const filters = catalogFilters(Object.fromEntries(new FormData(form)));
      const url = new URL(location.href);
      for (const field of form.elements) if (field.name) url.searchParams.delete(field.name);
      for (const [key,val] of Object.entries(filters)) if (key!=='sort' || val!=='featured') url.searchParams.set(key,val);
      replaceURL(url,{...history.state,catalogLimit:limit});
      const results = listResults(data,filters,favorites);
      matches = results.cars;
      count.textContent = resultCount(results);
      $('#results-description').textContent = resultDescription(filters);
      showVariants.hidden = !results.byModel || results.variantCount<=results.modelCount;
      showVariants.textContent = 'Vis alle '+results.variantCount+' varianter';
      showMatchesLabel.textContent = matches.length ? 'Vis '+resultCount(results) : 'Se søkeresultat';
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
      if (matches.length) grid.innerHTML = renderCards(matches.slice(0,limit));
      else if (filters.saved && !favorites.length) grid.innerHTML = empty('Ingen lagrede biler ennå','Trykk på hjertet ved en bil for å lagre den her.', '<a class="button dark small" href="/biler/">Finn biler</a>');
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
      filterRender();
    }
    showVariants.addEventListener('click',()=>{
      form.elements.show.value='variants';
      changed();
      count.focus({preventScroll:true});
    });
    function clearField(field) {
      if (field.type==='checkbox') field.checked = false;
      else field.value = '';
    }
    const liveFields = ['q','price','range'];
    form.addEventListener('input',event=>{ if (liveFields.includes(event.target.name)) changed(); });
    document.addEventListener('change',event=>{if (event.target.form === form && !liveFields.includes(event.target.name)) changed();});
    form.addEventListener('submit',event=>{event.preventDefault();changed();focusResults();});
    form.elements.q.addEventListener('keydown',event=>{
      if (event.key!=='Enter' || event.isComposing) return;
      event.preventDefault();
      focusResults();
    });
    form.addEventListener('reset',()=>setTimeout(changed,0));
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
      grid.insertAdjacentHTML('beforeend',renderCards(matches.slice(previous,limit)));
      updatePagination();
      replaceURL(location.href,{...history.state,catalogLimit:limit});
      stateUI();
      grid.children[previous]?.querySelector('h3 a').focus({preventScroll:true});
      grid.children[previous]?.scrollIntoView({block:'start'});
    });
    filterRender();
  }

  function bindTabs(wrapper, attribute, render) {
    const container = $(wrapper);
    if (!container) return;
    const buttons = all('button',container);
    const select = kind => {
      for (const button of buttons) button.setAttribute('aria-pressed',String(button.dataset[attribute]===kind));
      render(kind);
    };
    for (const button of buttons) button.addEventListener('click',()=>select(button.dataset[attribute]));
    select('');
  }

  bindTabs('#offer-tabs','offerKind',kind=>{
    const active = data.offers.filter(offer=>isActive(offer) && (!kind || offer.kind===kind));
    $('#offer-count').textContent = active.length + (active.length===1 ? ' aktivt tilbud for en bilvariant' : ' aktive tilbud fordelt på bilvarianter');
    $('#offer-list').innerHTML = active.length ? campaignList(active,byId,data.offers) : empty('Ingen aktive tilbud','Sjekk biloversikten for priser og spesifikasjoner.');
  });
  bindTabs('#news-tabs','newsKind',kind=>{
    const articles = publishedArticles(data).filter(article=>!kind || article.category===kind);
    $('#news-list').innerHTML = articles.length ? articles.map(articleCard).join('') : empty('Ingen artikler i denne kategorien','Velg en annen kategori.');
  });

  if (comparePage) {
    const box = $('#compare-search');
    const table = $('#compare-table');
    const overview = $('#compare-overview');
    const options = $('#compare-options');
    const differences = $('#compare-differences');
    const tabList = $('#compare-tabs');
    const tabs = all('[role="tab"]',tabList);
    const winterPanel = $('#compare-winter');
    const garagePanel = $('#compare-garage');
    const garage = { length:'', width:'' };
    let activeTab = tabs[0];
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
      if (box.disabled || !q && compare.length) {
        options.replaceChildren();
        return;
      }
      const saved=favorites.filter(id=>!compare.includes(id));
      const suggestions = q ? findCars(data,{q}) : saved.length ? saved.map(id=>byId.get(id)) : listResults(data,{}).cars;
      const available=suggestions.filter(c=>!compare.includes(c.id));
      const heading=q ? (available.length>6?'Viser seks treff. Skriv mer for å avgrense søket.':'') :
        saved.length?'Legg til fra lagrede biler':'Prøv en av disse modellene';
      options.innerHTML = (heading?'<h2>'+heading+'</h2>':'')+
        (available.slice(0,q?6:3).map(car=>{
          const price=marketPrice(car,data.offers);
          return `<button type="button" data-compare="${car.id}" aria-label="Legg til ${e(carTitle(car))} ${e(car.trim)}">${car.image?carImage(car,'thumb'):''}
            <span><strong>${e(carTitle(car))}</strong><small>${e(car.trim)}</small>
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
    options.addEventListener('click',event=>{
      if (!event.target.closest('[data-compare]') || compare.length>=comparisonLimit) return;
      box.value='';
    });
    $('#compare-share').addEventListener('click',async ()=>{
      const url = new URL(location.href);
      url.searchParams.set('biler',compare.join(','));
      if (differences.checked) url.searchParams.set('forskjeller','1');
      try { await navigator.clipboard.writeText(url.href); toast('Lenken er kopiert'); }
      catch { window.prompt('Kopier lenken til sammenligningen',url.href); }
    });
    compareRender = () => {
      box.disabled = compare.length>=comparisonLimit;
      box.placeholder = box.disabled ? 'Fjern en bil for å bytte' : 'Søk etter merke, modell eller variant';
      if (box.disabled) box.value='';
      choices();
      const chosen = compare.map(id=>byId.get(id));
      $('#compare-selection').hidden = !chosen.length;
      $('#compare-status').textContent = chosen.length+' av '+comparisonLimit+' valgte biler'+(chosen.some(c=>c.image?.startsWith('/media/modell-'))?' · Bildene er KI-illustrasjoner.':'');
      $('#compare-cars').innerHTML = chosen.map(car=>`<li>
        ${carImage(car,'cover')}<div class="compare-car-name"><a class="text-link" href="${carHref(car.id)}">${e(carTitle(car))}</a><span>${e(car.trim)}</span></div>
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
      const remaining = specs.filter(spec=>!mainKeys.includes(spec.key));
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
      const mainRows = row('Pris',car=>nok(prices.get(car.id).value),'compare-price')+row('Prisstatus',car=>priceStatus(prices.get(car.id)))+specRows(highlights);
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
  if ($('#saved-backup')) {
    const file = $('#backup-file');
    const status = $('#backup-status');
    const snapshot = ()=>({favorites:read('favorites'),compare:read('compare'),searches:read('searches-v1'),
      notes:shortlistEntries(),quotes:read('mobile-quotes-v1'),priceWatches:read('mobile-price-watches-v1')});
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
        filterRender?.();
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
    favorites = savedIds(read('favorites'));
    if (!comparePage) compare = validIds(read('compare')).slice(0,comparisonLimit);
    if (form) filterRender();
    else stateUI();
  });
  stateUI();
}

const offline = document.getElementById('offline-catalog');
const catalog = offline ? Promise.resolve(JSON.parse(offline.textContent)) : fetch('/api/v1/catalog.json').then(response=>{
  if (!response.ok) throw new Error('Catalog failed to load');
  if (response.headers.get('x-bilguide-offline')==='1') {
    const indicator = document.getElementById('offline-indicator');
    indicator.textContent='Viser lagret innhold. Priser og tilbud kan ha endret seg.';
    indicator.dataset.cached='true';
    indicator.hidden=false;
  }
  if (response.headers.get('x-bilguide-retained')==='1') {
    const indicator = document.getElementById('offline-indicator');
    indicator.textContent='Viser en nyere katalog som allerede er lagret på enheten.';
    indicator.dataset.cached='true';
    indicator.hidden=false;
  }
  return response.json();
});
catalog.then(bind).catch(()=>{
  const indicator=$('#offline-indicator');
  indicator.dataset.failed='true';
  indicator.innerHTML='Bildata kunne ikke lastes. <button class="plain" type="button">Prøv igjen</button>';
  indicator.hidden=false;
  indicator.querySelector('button').addEventListener('click',()=>location.reload());
});
