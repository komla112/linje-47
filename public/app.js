import { carHref, carOffers, carTitle, catalogFilters, comparisonLimit, dateLabel, findCars, isActive, listResults, marketPrice, nok, pageSize, pct, priceStatus } from './core.js';
import { articleCard, campaignList, carCard, carDetail, carImage, esc, icon, purchaseSummary, publishedArticles, resultCount, resultDescription, specValue } from './view.js';
import { specs } from './specs.js';
import { bindPurchase } from './purchase-app.js';
import { bindFinance } from './finance-app.js';
import { purchaseSelection } from './purchase.js';

const $ = (selector, parent = document) => parent.querySelector(selector);
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const e = esc;
const params = new URLSearchParams(location.search);
const route = document.body.dataset.previewRoute || location.pathname;
function replaceURL(url) {
  try { history.replaceState(null,'',url); }
  catch (error) { if (location.protocol !== 'file:') throw error; }
}
const menu = $('#menu-button');
const nav = $('#nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
  nav.classList.toggle('open', open);
}
menu?.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu?.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

function read(key) {
  try { const data = JSON.parse(localStorage.getItem('bilguide:' + key)); return Array.isArray(data) ? data : []; }
  catch { return []; }
}

function keep(key, value) {
  try { localStorage.setItem('bilguide:' + key, JSON.stringify(value)); }
  catch { /* The page still works in memory. */ }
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
  let favorites = validIds(read('favorites'));
  let compare = validIds(explicitComparison ? params.get('biler').split(',') : read('compare')).slice(0, comparisonLimit);
  let filterRender = null;
  let compareRender = null;

  function stateUI() {
    if (route==='/biler/') {
      const mobileDock = $('.mobile-dock');
      const savedOnly = $('#filters')?.elements.saved.checked;
      mobileDock.querySelector('[aria-current]')?.removeAttribute('aria-current');
      mobileDock.querySelector(savedOnly?'a[href="/biler/?saved=1"]':'a[href="/biler/"]')?.setAttribute('aria-current','page');
    }
    const favCount = $('#fav-count');
    favCount.hidden = !favorites.length;
    favCount.textContent = favorites.length;
    const count = $('#compare-count');
    count.hidden = !compare.length;
    count.textContent = compare.length;
    for (const btn of all('[data-fav]')) btn.setAttribute('aria-pressed', favorites.includes(btn.dataset.fav));
    for (const btn of all('[data-compare]')) btn.setAttribute('aria-pressed', compare.includes(btn.dataset.compare));
    const tray = $('#compare-tray');
    tray.hidden = onComparisonScreen || compare.length === 0;
    if (!tray.hidden) tray.innerHTML = '<div class="tray-items"><strong>Valgte biler</strong>' + compare.map(id=>'<span>'+e(carTitle(byId.get(id)))+'<button type="button" data-remove-compare="'+id+'" aria-label="Fjern '+e(carTitle(byId.get(id)))+'">'+icon('close',13)+'</button></span>').join('') + '</div><a class="button dark small" href="/sammenlign/">Sammenlign (' + compare.length + ')</a>';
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
      if ($('#filters')?.elements.saved.checked) filterRender?.();
      stateUI();
      toast(favorites.includes(id) ? 'Lagt til i favoritter' : 'Fjernet fra favoritter');
    }
    if (button.dataset.compare && byId.has(button.dataset.compare)) {
      const id = button.dataset.compare;
      if (compare.includes(id)) return setComparison(compare.filter(key=>key!==id));
      if (compare.length >= comparisonLimit) return toast('Du kan sammenligne opptil tre biler.');
      setComparison([...compare,id]);
    }
    if (button.dataset.removeCompare) setComparison(compare.filter(id=>id!==button.dataset.removeCompare));
  });

  const homeGrid = $('#featured-cars');
  if (homeGrid) homeGrid.innerHTML = listResults(data,{}).cars.slice(0,3).map(car=>carCard(car,data,true)).join('');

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
    const labels = {q:'Søk',brand:'Merke',price:'Makspris',range:'Min. WLTP',tow:'Min. hengervekt',seats:'Min. seter',boot:'Min. plass',saved:'Favoritter',offer:'Kampanje',rate:'Kampanjerente',verified:'Priser sjekket hos bilmerket'};
    const filterToggle = $('#mobile-filter');
    const filterOptions = $('#filter-options');
    const showMatches = $('#apply-filters');
    const mobile = matchMedia('(max-width: 820px)');
    let filterOpen = false;
    let filterCount = 0;
    function filterPanel() {
      filterToggle.hidden = !mobile.matches;
      showMatches.hidden = !mobile.matches;
      filterOptions.hidden = mobile.matches && !filterOpen;
      filterToggle.setAttribute('aria-expanded',String(filterOpen));
      filterToggle.querySelector('span').textContent = (filterOpen ? 'Skjul filtre' : 'Vis filtre')+(filterCount ? ' · '+filterCount+' aktive' : '');
    }
    mobile.addEventListener('change',filterPanel);
    filterToggle.addEventListener('click',()=>{filterOpen=!filterOpen;filterPanel();});
    showMatches.addEventListener('click',()=>{
      filterOpen=false;
      filterPanel();
      const count = $('#results-count');
      count.focus({preventScroll:true});
      count.scrollIntoView({block:'start'});
    });
    let limit = pageSize;
    for (const field of form.elements) {
      const value = params.get(field.name);
      if (field.type === 'checkbox') field.checked = value === '1';
      if (value !== null && field.type !== 'checkbox') {
        if (field.tagName !== 'SELECT' || all('option',field).some(item=>item.value===value)) field.value = value;
      }
    }
    if (['boot','seats','tow'].some(key=>form.elements[key].value)) $('.more-filters').open = true;
    filterRender = () => {
      const filters = catalogFilters(Object.fromEntries(new FormData(form)));
      const url = new URL(location.href);
      for (const field of form.elements) if (field.name) url.searchParams.delete(field.name);
      for (const [key,val] of Object.entries(filters)) if (key!=='sort' || val!=='featured') url.searchParams.set(key,val);
      replaceURL(url);
      const results = listResults(data,filters,favorites);
      const matches = results.cars;
      $('#results-count').textContent = resultCount(results);
      $('#results-description').textContent = resultDescription(results);
      showMatches.textContent = 'Vis '+matches.length+' treff';
      filterCount = Object.keys(filters).filter(key=>key!=='q'&&key!=='sort'&&key!=='show').length;
      filterPanel();
      grid.innerHTML = matches.length ? matches.slice(0,limit).map(car=>carCard(car,data)).join('') : empty('Ingen treff', 'Prøv et annet søk eller fjern et filter.', '<button type="reset" class="button light small" form="filters">Nullstill filtre</button>');
      more.hidden = matches.length <= limit;
      tags.innerHTML = Object.entries(filters).filter(([key])=>key!=='sort'&&key!=='show').map(([key,val])=>{
        const field = form.elements[key];
        const value = field.tagName==='SELECT' ? field.selectedOptions[0].textContent : key==='price' ? nok(Number(val)) : key==='range' ? val+' km' : val;
        const label = field.type==='checkbox' ? labels[key] : labels[key] ? labels[key]+' '+value : value;
        return '<button type="button" data-clear="'+key+'" aria-label="Fjern filter '+e(label)+'">'+e(label)+icon('close',13)+'</button>';
      }).join('');
      stateUI();
    };
    function changed() { limit = pageSize; filterRender(); }
    form.addEventListener('input',event=>{ if (['q','price','range'].includes(event.target.name)) changed(); });
    document.addEventListener('change',event=>{if (event.target.form === form && event.target.name!=='q') changed();});
    form.addEventListener('submit',event=>{event.preventDefault();changed();});
    form.addEventListener('reset',()=>setTimeout(changed,0));
    tags.addEventListener('click',event=>{
      const key=event.target.closest('[data-clear]')?.dataset.clear;
      if (!key) return;
      const field = form.elements[key];
      if (field.type==='checkbox') field.checked=false; else field.value='';
      changed();
    });
    more.addEventListener('click',()=>{limit+=pageSize;filterRender();});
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
    $('#offer-list').innerHTML = active.length ? campaignList(active,byId) : empty('Ingen aktive tilbud','Sjekk biloversikten for priser og spesifikasjoner.');
  });
  bindTabs('#news-tabs','newsKind',kind=>{
    const articles = publishedArticles(data).filter(article=>!kind || article.category===kind);
    $('#news-list').innerHTML = articles.length ? articles.map(articleCard).join('') : empty('Ingen artikler i denne kategorien','Velg en annen kategori.');
  });

  if (comparePage) {
    const box = $('#compare-search');
    const table = $('#compare-table');
    const options = $('#compare-options');
    const differences = $('#compare-differences');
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
      options.innerHTML = box.value.trim() ? findCars(data,{q:box.value}).filter(c=>!compare.includes(c.id)).slice(0,6).map(c=>'<button type="button" data-compare="'+c.id+'">'+e(carTitle(c))+' · '+e(c.trim)+'</button>').join('') || '<p>Ingen treff i biloversikten.</p>' : '';
    }
    box.addEventListener('input',choices);
    box.addEventListener('keydown',event=>{
      if (event.key!=='Enter' || event.isComposing) return;
      event.preventDefault();
      options.querySelector('button')?.focus();
    });
    options.addEventListener('click',event=>{
      if (!event.target.closest('[data-compare]') || compare.length>=comparisonLimit) return;
      box.value='';
      box.focus({preventScroll:true});
    });
    $('#compare-share').addEventListener('click',async ()=>{
      const url = new URL(location.href);
      url.searchParams.set('biler',compare.join(','));
      if (differences.checked) url.searchParams.set('forskjeller','1');
      try { await navigator.clipboard.writeText(url.href); toast('Lenken er kopiert'); }
      catch { window.prompt('Kopier lenken til sammenligningen',url.href); }
    });
    compareRender = () => {
      choices();
      const chosen = compare.map(id=>byId.get(id));
      $('#compare-status').textContent = chosen.length+' av '+comparisonLimit+' valgte biler';
      $('#compare-share').disabled = !chosen.length;
      $('#compare-cost-link').href = '/eierkostnad/'+(chosen.length?'?biler='+chosen.map(car=>car.id).join(','):'');
      differences.disabled = chosen.length < 2;
      if (!chosen.length) { table.innerHTML=empty('Velg biler å sammenligne','Søk over eller legg til modeller fra biloversikten.'); return; }
      const row = (label,render) => {
        const values = chosen.map(render);
        if (chosen.length>1 && differences.checked && new Set(values).size===1) return '';
        return '<tr><th scope="row">'+e(label)+'</th>'+values.map(value=>'<td>'+e(value)+'</td>').join('')+'</tr>';
      };
      const header = chosen.map(c=>'<th scope="col">'+(c.image ? carImage(c,'cover') : '')+'<a class="text-link" href="'+carHref(c.id)+'">'+e(carTitle(c))+'</a><span class="trim">'+e(c.trim)+'</span><button class="plain" type="button" data-remove-compare="'+c.id+'" aria-label="Fjern '+e(carTitle(c)+' '+c.trim)+'">Fjern</button></th>').join('');
      const rates = car => data.offers.filter(offer=>offer.car===car.id && offer.kind==='Rente' && isActive(offer))
        .map(offer=>pct(offer.rate)+' i '+offer.months+' mnd.').join(' · ') || 'Ingen registrert';
      const sections = [...new Set(specs.map(s=>s.group))].map(group=>{
        const rows = specs.filter(spec=>spec.group===group).map(spec=>row(spec.label,car=>specValue(car,spec))).join('');
        return rows ? '<tr class="table-group"><th scope="colgroup" colspan="'+(chosen.length+1)+'">'+e(group)+'</th></tr>'+rows : '';
      }).join('');
      const prices=new Map(chosen.map(car=>[car.id,marketPrice(car,data.offers)]));
      const equipment = new Map(chosen.flatMap(car=>(car.equipment||[]).map(item=>[item.id,item.label])));
      const equipmentRows = [...equipment].map(([id,label])=>row(label,car=>{
        const item = car.equipment?.find(entry=>entry.id===id);
        if (!item) return 'Ikke kartlagt';
        if (item.status==='standard') return 'Inkludert';
        if (item.status==='unavailable') return 'Ikke tilgjengelig';
        return item.price==null?'Tilvalg · pris hos forhandler':'Tilvalg · '+nok(item.price);
      })).join('');
      const equipmentSection = equipmentRows?'<tr class="table-group"><th scope="colgroup" colspan="'+(chosen.length+1)+'">Utstyr</th></tr>'+equipmentRows:'';
      table.innerHTML = (chosen.length===3?'<p class="compare-hint">Sveip i tabellen for å se alle tre bilene.</p>':'')+
        '<div class="compare-scroll" data-cars="'+chosen.length+'" tabindex="0" role="region" aria-label="Rullbar sammenligning"><table><caption class="visually-hidden">Pris, utstyr og spesifikasjoner for valgte varianter</caption><thead><tr><th scope="col">Bilvariant</th>'+header+'</tr></thead><tbody>'+row('Pris',c=>nok(prices.get(c.id).value))+row('Pristype',c=>prices.get(c.id).label)+row('Prisstatus',c=>priceStatus(prices.get(c.id)))+row('Siste kildekontroll',c=>dateLabel(prices.get(c.id).checked))+row('Kampanjerente (nominell)',rates)+row('Aktive kampanjer',c=>data.offers.filter(o=>o.car===c.id&&isActive(o)).length)+equipmentSection+sections+'</tbody></table></div>';
    };
    compareRender();
  }
  bindFinance(data,byId,params);
  bindPurchase(data,params,compare,replaceURL,stateUI);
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
  return response.json();
});
catalog.then(bind).catch(()=>{
  const indicator=$('#offline-indicator');
  indicator.dataset.failed='true';
  indicator.innerHTML='Bildata kunne ikke lastes. <button class="plain" type="button">Prøv igjen</button>';
  indicator.hidden=false;
  indicator.querySelector('button').addEventListener('click',()=>location.reload());
});
