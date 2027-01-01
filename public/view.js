import { articleHref, carHref, carOffers, carTitle, catalogFilters, catalogHighlights, catalogPage, catalogSorts, comparisonFacts, comparisonPriceNote, dateLabel, escapeHtml, hasServiceFilters, invalidPriceRange, listResults, marketPrice, measure, nok, pageSize, pct, priceEvidence, priceProvenance, priceRangeError, priceStatus, resultHighlight, servicePlanFor, today } from './core.js';
import { catalogHighlightFor, serviceFilterCount, serviceFilterFields, servicePanel, specs } from './specs.js';
import { catalogTime } from './catalog-version.js';
import { campaignPreview, maxPurchaseAddition, priceWithAdditions, purchaseLoanLink, purchaseOwnershipLink, purchaseSelection } from './purchase.js';
import { differentWinterConditions, winterResult, winterTestFor, winterTests } from './winter.js';

export const esc = escapeHtml;
const e = esc;
const asset = path => globalThis.bilguideOfflineAssets?.[path] || path;
const paths = {
 home:'<path d="m3 11 9-7 9 7m-16-1v10h14V10m-9 10v-6h4v6"/>',
 news:'<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',
 boot:'<rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V4h6v3m-7 0v13m8-13v13"/>',
 tow:'<path d="M3 16V6h13v10H9m-6 0h2m11 0h5v-2"/><circle cx="7" cy="16" r="2.4"/>',
 wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6a2 2 0 0 0 0 5h6M5 5l11-3 1 3"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
 heart:'<path d="M20.8 8.7c0 4-4.4 7.6-8.8 10.4-4.4-2.8-8.8-6.4-8.8-10.4a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z"/>',
 compare:'<path d="M5 19V9m7 10V5m7 14v-6"/><path d="M3 19h18"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
 external:'<path d="M13 5h6v6m0-6-9 9"/><path d="M19 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',
 sliders:'<path d="M4 6h16m-16 6h16m-16 6h16M9 4v4m6 2v4m-6 2v4"/>',
 car:'<path d="m5 10 2-5h10l2 5m-14 0h14l1.5 2v5H3.5v-5L5 10Zm1 7v2m12-2v2M7 14h2m6 0h2"/>',
 range:'<path d="M3 16a9 9 0 1 1 18 0M12 13l4-4M5 16h14"/>',
 charge:'<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8Z"/>',
 drive:'<circle cx="12" cy="12" r="8"/><path d="M4 11h16m-11 1 3 4 3-4m-3 4v4"/>',
 tag:'<path d="M3 5h8l9 9-6 6-9-9V5Zm5 3h.01"/>',
 calendar:'<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9h.01"/>'
};
export const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
export const logo = (href = '/') => `<a class="brand" href="${href}" aria-label="Bilkjøpsguiden – forsiden"><img class="brand-lockup" src="${asset('/brand.svg')}" alt="" width="327" height="64"></a>`;
export const external = (href, label) => `<a class="text-link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(label)} ${icon('external',15)}</a>`;
export const navItems = [['/biler/','Finn bil'],['/bilvelger/','Bilvelger'],['/vintertest/','Vintertest'],['/eierkostnad/','Eierkostnad'],['/kampanjer/','Kampanjer'],['/nyheter/','Nyheter']];
const mobileNav = [
  ['/biler/','Finn bil','search'],
  ['/lagret/','Lagret','heart','dock-heart'],
  ['/sammenlign/','Sammenlign','compare','dock-compare'],
  ['/eierkostnad/','Kostnad','wallet']
];
const menuGroups = [
  ['Velg bil', [
    ['/','Forside','home'], ['/biler/','Finn bil','search'], ['/bilvelger/','Bilvelger','sliders'],
    ['/lagret/','Lagret','heart'], ['/sammenlign/','Sammenlign','compare'], ['/vintertest/','Vintertest','range'], ['/kampanjer/','Kampanjer','tag']
  ]],
  ['Kjøp og kostnad', [
    ['/eierkostnad/','Eierkostnad','wallet'], ['/finansiering/','Lånekalkulator','wallet'],
    ['/kjopsguide/','Kjøpsguide','info'], ['/nyheter/','Nyheter','news']
  ]]
];
function currentLink(path, href, related=false) {
  if (path===href) return ' aria-current="page"';
  if (related || href!=='/' && path.startsWith(href)) return ' aria-current="location"';
  return '';
}
export function frame(page, body) {
  const dockParent = {'/bilvelger/':'/biler/','/finansiering/':'/eierkostnad/'}[page.path];
  return `<a class="skip" href="#hovedinnhold">Til hovedinnhold</a>
  <header class="header"><div class="wrap header-inner">${logo()}
  <nav class="nav" aria-label="Hovedmeny">${navItems.map(([url,label])=>'<a href="'+url+'"'+currentLink(page.path,url)+'>'+label+'</a>').join('')}</nav>
  <div class="header-actions"><a class="icon-button saved-nav" href="/lagret/" aria-label="Lagret" title="Lagret"${currentLink(page.path,'/lagret/')}>${icon('heart')}<span id="fav-count" class="count-badge" hidden></span></a><a class="button compact light" href="/sammenlign/"${currentLink(page.path,'/sammenlign/')}>${icon('compare',18)} <span>Sammenlign</span><span id="compare-count" hidden></span></a></div>
  </div></header>
  <div id="catalog-status" class="catalog-status" role="status" hidden></div>
  <nav class="mobile-dock" aria-label="Hurtignavigasjon">${mobileNav.map(([href,label,symbol,count])=>'<a href="'+href+'"'+currentLink(page.path,href,href===dockParent)+'>'+icon(symbol,20)+'<span>'+label+'</span>'+(count?'<span class="count-badge" id="'+count+'" hidden></span>':'')+'</a>').join('')}
    ${page.showSitemap ? `<a href="/sidekart/" data-menu-fallback aria-label="Meny på sidekartet"${currentLink(page.path,'/sidekart/')}>${icon('menu',20)}<span>Meny</span></a>` : ''}
    <button type="button" data-open-menu aria-haspopup="dialog" aria-controls="site-menu" hidden>${icon('menu',20)}<span>Meny</span></button>
  </nav>
  <main id="hovedinnhold" tabindex="-1">${body}</main>
  <footer class="footer"><div class="wrap footer-inner">${logo()}<nav aria-label="Bunnmeny"><a href="/om/">Om guiden og kildene</a><a href="/finansiering/">Lånekalkulator</a><a href="/kjopsguide/">Kjøpsguide</a><a href="/kontakt/">Hjelp og kontakt</a><a href="/personvern/">Personvern</a>${page.showSitemap?'<a href="/sidekart/">Sidekart</a>':''}</nav><small>Norsk nybilguide · Priser i NOK</small></div></footer>
  <dialog class="site-menu" id="site-menu" aria-labelledby="site-menu-title">
    <div class="site-menu-header"><h2 id="site-menu-title">Meny</h2><button class="icon-button light" type="button" id="close-menu" aria-label="Lukk meny" autofocus>${icon('close')}</button></div>
    <nav class="site-menu-links" aria-label="Alle sider">${menuGroups.map(([heading,links])=>
      '<section><h3>'+heading+'</h3><ul>'+links.map(([href,label,symbol])=>
      '<li><a href="'+href+'"'+currentLink(page.path,href)+'>'+icon(symbol,19)+'<span>'+label+'</span></a></li>').join('')+'</ul></section>').join('')}
      <div class="site-menu-meta"><a href="/om/"${currentLink(page.path,'/om/')}>Om guiden</a><a href="/personvern/"${currentLink(page.path,'/personvern/')}>Personvern</a></div>
    </nav>
  </dialog>
  <div id="compare-tray" class="compare-tray" hidden></div><div id="toast" class="toast" role="status" aria-live="polite"></div>`;
}
export function breadcrumb(...items) {
  return `<nav class="crumb" aria-label="Brødsmuler"><ol role="list">${[['/','Forside'],...items].map(([href,label],index)=>
    `<li>${index ? '<span aria-hidden="true">/</span>' : ''}${href ? `<a href="${e(href)}">${e(label)}</a>` : `<span aria-current="page">${e(label)}</span>`}</li>`
  ).join('')}</ol></nav>`;
}
const illustrated = car => car.image?.startsWith('/media/modell-');
export function carImage(car, className = '', eager = false, decorative = false) {
  const alternative = decorative ? '' : (illustrated(car)?'Illustrasjon av ':'')+carTitle(car);
  return car.image ? `<img class="${className}" src="${e(asset(car.image))}" alt="${e(alternative)}" width="800" height="400" loading="${eager ? 'eager' : 'lazy'}" decoding="async">` : `<div class="car-placeholder ${className}" aria-hidden="true">${icon('car',62)}</div>`;
}

function vehicleGallery(gallery) {
  if (!gallery?.photos.length) return '';
  return '<details class="vehicle-gallery"><summary>Fotografier av ' + e(gallery.pictured) + ' · ' + gallery.photos.length +
    '</summary>' + (gallery.note ? '<p>' + e(gallery.note) + '</p>' : '') +
    '<div class="vehicle-gallery-grid">' + gallery.photos.map(photo=>'<figure><img src="' + e(asset(photo.image)) +
      '" alt="' + e(photo.subject + ' · ' + gallery.pictured) + '" loading="lazy" decoding="async"><figcaption><strong>' +
      e(photo.subject) + '</strong><small>' + external(photo.source,photo.credit) + ' · ' +
      external(photo.licenseUrl,photo.license) + (photo.changes ? ' · ' + e(photo.changes) : '') +
      '</small></figcaption></figure>').join('') + '</div></details>';
}
function carHighlight(car, key, price) {
  const highlight=catalogHighlightFor(car,key,price);
  if (!highlight) return '';
  const {label,value,note,test,exact,measuredCharge}=highlight;
  const otherCar=key==='winter' && !exact && test?.carId;
  const link=test && (key==='winter' || key==='charge' && measuredCharge)
    ? `<a class="text-link" href="${carHref(otherCar || car.id)}#vintertest">${otherCar?'Se testet utgave':'Se vintertesten'}</a>`
    : key==='charge' && car.chargeTimeSource ? external(car.chargeTimeSource,'Kilde for ladetid') : '';
  return `<dl class="car-highlight"><div><dt>${e(label)}</dt><dd><strong>${e(value)}</strong>${note?`<small>${e(note)}</small>`:''}${link}</dd></div></dl>`;
}

function extraFacts(car,priority) {
  const facts=[
    [car.batteryBasis==='Netto'?'Batteri netto':car.batteryBasis==='Brutto'?'Batteri brutto':'Batteri',car.battery,'kWh'],
    ['Lading 10–80 %',car.chargeMinutes,'min'],
    ['Seter',car.seats,''],
    ['Bagasjerom',priority==='space'?null:car.boot,'l'],
    ['Tilhengervekt',priority==='towing'?null:car.tow,'kg'],
    ['Effekt',car.power,'hk']
  ].filter(([,value])=>value!=null).slice(0,4);
  if (!facts.length) return car.summary ? '<p class="note">'+e(car.summary)+'</p>' : '';
  return '<dl class="extra-facts">'+facts.map(([label,value,unit])=>
    '<div><dt>'+label+'</dt><dd>'+e(unit?measure(value,unit):value)+'</dd></div>').join('')+'</dl>';
}

export function carCard(car, data, eager = false, priority = 'price', extra = '', highlight = '', showWinter = false) {
  const price = marketPrice(car, data.offers);
  const offers = carOffers(data,car.id);
  const rate = offers.find(o => o.kind === 'Rente');
  const variant = e(carTitle(car)+' '+car.trim);
  const electric = ['Elbil','Ladbar hybrid'].includes(car.fuel);
  const facts = [
    electric ? ['range','Rekkevidde',measure(car.range,'km'),'Elektrisk rekkevidde (WLTP)'] : ['range','Forbruk',measure(car.fuelUse,'l/100 km'),'Drivstofforbruk (WLTP)'],
    ['drive','Drivhjul',car.drive],
    electric ? ['charge','Hurtiglading',measure(car.charging,'kW'),'Maks hurtiglading (DC)'] : ['car','Bagasjerom',measure(car.boot,'l')]
  ];
  if (priority==='space') facts[2]=['boot','Bagasjerom',measure(car.boot,'l')];
  if (priority==='towing') facts[2]=['tow','Tilhenger',measure(car.tow,'kg'),'Tilhengervekt med brems'];
  return `<article class="car-card">
    ${car.image ? '<a class="car-media" href="'+carHref(car.id)+'" tabindex="-1" aria-hidden="true">'+carImage(car,'cover',eager)+(illustrated(car)?'<span>Illustrasjon</span>':'')+'</a>' : ''}
    <div class="card-content">
    <div class="card-summary">
    <div class="car-kicker">${icon('car',18)} ${e(car.body)} · ${e(car.fuel)}${car.availability==='Oppført for salg'?'':' · '+e(car.availability)}</div>
    <button type="button" class="icon-button favorite" data-fav="${car.id}" aria-label="Lagre ${variant} som favoritt" aria-pressed="false">${icon('heart',20)}</button>
    <h3><a href="${carHref(car.id)}">${e(carTitle(car))}</a></h3><p class="trim">${e(car.trim)}</p>
    <div class="card-price${highlight==='price'?' card-price-highlight':''}"><strong>${price.value == null ? 'Pris avventes' : e(nok(price.value))}</strong>
      <span>${price.value == null ? '' : e(price.verified ? price.label+' · '+priceStatus(price) : priceStatus(price))}</span>
      ${rate ? '<span class="badge rate-badge">'+e(pct(rate.rate))+' kampanjerente</span>' : ''}</div>
    </div><div class="card-details">
    ${showWinter && highlight!=='winter' ? carHighlight(car,'winter',price) : ''}
    ${highlight==='price' ? '' : carHighlight(car,highlight,price)}
    ${car.image?'':extraFacts(car,priority)}
    <dl class="mini-facts">${facts.map(([symbol,label,value,title])=>`<div title="${title||label}"><dt>${icon(symbol,15)} ${label}</dt><dd>${e(!value||value==='–'?'Ukjent':value)}</dd></div>`).join('')}</dl>
    <div class="card-actions"><a class="button light small" href="${carHref(car.id)}">Se bilen<span class="visually-hidden"> ${variant}</span> ${icon('arrow',16)}</a><button class="button subtle small" type="button" data-compare="${car.id}" aria-label="Sammenlign ${variant}" aria-pressed="false">${icon('compare',17)} <span data-compare-label>Sammenlign</span></button></div>${extra}</div></div></article>`;
}
const shortcutLinks = [
  ['/biler/?price=350000','Maks 350 000 kr','wallet'],
  ['/biler/?drive=Firehjulstrekk','Firehjulstrekk','drive'],
  ['/biler/?range=450','Minst 450 km','range'],
  ['/biler/?rate=1','Kampanjerente','tag']
];
export function catalogViewStamp(data,day=today()) {
  const published = catalogTime(data);
  return Number.isFinite(published) ? published+'/'+day : '';
}

export const homeHeroImages = {
  800:'/media/fjord-800.webp',
  1200:'/media/fjord-1200.webp',
  1840:'/media/fjord.webp'
};
const heroSrcset = Object.entries(homeHeroImages).map(([width,path])=>path+' '+width+'w').join(', ');
const heroSizes = '(max-width: 540px) calc(100vw - 28px), (max-width: 820px) calc(100vw - 36px), (max-width: 1120px) calc(100vw - 60px), (max-width: 1328px) calc(100vw - 88px), 1240px';

export function home(data,{offline=false}={}) {
  const featured = listResults(data,{}).cars.slice(0,3);
  const brands = new Set(data.cars.map(car=>car.brand)).size;
  return `<section class="wrap hero" aria-labelledby="home-title">
  <figure class="hero-figure"><img src="${asset(homeHeroImages[1840])}"${offline?'':` srcset="${heroSrcset}" sizes="${heroSizes}"`} alt="" width="1840" height="736" fetchpriority="high"><figcaption>Illustrasjonsbilde</figcaption></figure>
  <div class="hero-copy">
    <h1 id="home-title">Finn din<br>neste nybil<span>.</span></h1>
    <p class="hero-desc">Sammenlign pris, rekkevidde og hva bilen koster å eie.</p>
    <form class="hero-search" action="/biler/" method="get" role="search" aria-label="Søk i biloversikten">
      <label class="visually-hidden" for="hero-q">Søk etter bilmerke, modell eller variant</label>${icon('search',21)}
      <input id="hero-q" aria-controls="suggestions" name="q" type="search" placeholder="Merke eller modell" autocomplete="off" enterkeyhint="search" maxlength="160">
      <button class="button dark" type="submit">Søk ${icon('arrow',17)}</button>
      <div id="suggestions" role="region" aria-label="Søkeforslag" hidden></div>
      <span class="visually-hidden" id="hero-search-status" role="status"></span>
    </form>
    <div class="hero-actions"><a class="hero-chooser" href="/bilvelger/">${icon('sliders',17)} <span>Hjelp meg å velge bil</span> ${icon('arrow',16)}</a>
    <a class="hero-chooser" href="/vintertest/">${icon('range',17)} <span>Se vintertester</span> ${icon('arrow',16)}</a></div>
  </div>
  </section>
  <nav class="wrap hero-shortcuts" aria-label="Hurtigfiltre for bilsøk">${shortcutLinks.map(([url,label,symbol])=>'<a href="'+url+'">'+icon(symbol,17)+e(label)+'</a>').join('')}</nav>
  <section class="wrap section home-models"><div class="section-heading"><div><h2>Utforsk nybiler</h2><p>${data.cars.length} bilvarianter fra ${brands} merker</p></div><a class="button light" href="/biler/">Se alle biler ${icon('arrow',18)}</a></div>
    <div class="cards" id="featured-cars" data-catalog-stamp="${catalogViewStamp(data)}">${featured.map((car,index)=>carCard(car,data,index===0)).join('')}</div>
    <a class="catalog-freshness" href="/om/">${icon('calendar',16)} Oppdatert ${dateLabel(data.updated)} ${icon('arrow',15)}</a></section>
  <div class="wrap section"><div class="route-grid">
    <a class="route-tile" data-topic="campaign" href="/kampanjer/"><span class="route-icon">${icon('tag',24)}</span><h3>Kampanjer</h3><p>Sammenlign kontantrabatt, renter og vilkår.</p>${icon('arrow',19)}</a>
    <a class="route-tile" data-topic="cost" href="/eierkostnad/"><span class="route-icon">${icon('compare',24)}</span><h3>Eierkostnad</h3><p>Regn på finansiering, verditap og utgifter i bruk.</p>${icon('arrow',19)}</a>
    <a class="route-tile" data-topic="guide" href="/kjopsguide/"><span class="route-icon">${icon('info',24)}</span><h3>Kjøpsguide</h3><p>Se hva du bør sjekke før du velger bil.</p>${icon('arrow',19)}</a>
  </div></div>
  <section class="wrap section"><div class="section-heading"><div><h2>Siste nytt</h2></div><a class="button light" href="/nyheter/">Se alle artikler ${icon('arrow',18)}</a></div><div class="cards">${publishedArticles(data).slice(0,3).map(articleCard).join('')}</div></section>`;
}
export const option = (value,label = value, selected = '') => `<option value="${e(value)}"${String(value) === String(selected) ? ' selected' : ''}>${e(label)}</option>`;
export function select(name,label,items,zero,selected='') {
  const choices = items.map(item=>Array.isArray(item) ? item : [item,item]);
  if (selected && !choices.some(([value])=>String(value)===String(selected))) choices.push([selected,selected]);
  return `<label>${e(label)}<select name="${name}">${option('',zero,selected)}${choices.map(([value,text])=>option(value,text,selected)).join('')}</select></label>`;
}
const numberFilter = (name,label,placeholder,max,items,value,description='') => `<label>${label}<input type="number" name="${name}" value="${e(value)}" min="1" max="${max}" placeholder="${placeholder}" inputmode="numeric"${description?' aria-describedby="'+description+'"':''} ${items.length?'list="values-'+name+'"':''}></label>${items.length?'<datalist id="values-'+name+'">'+items.map(item=>option(item)).join('')+'</datalist>':''}`;
const quickFilters = [
  ['fuel','Elbil','Elbil','charge'],
  ['price','400000','Maks 400 000 kr','wallet'],
  ['drive','Firehjulstrekk','Firehjulstrekk','drive'],
  ['availability','Kommende','Kommende biler','calendar'],
  ['offer','1','Kampanje','tag']
];
export const catalogPageTitle = 'Nybiler og elbiler i Norge';

export function catalog(data,{query}={}) {
  const values = Object.fromEntries(query || []);
  const filters = catalogFilters(values);
  const badPrice = invalidPriceRange(filters);
  const results = listResults(data,filters);
  const page = catalogPage(values.page,results.cars.length);
  const offset = (page-1)*pageSize;
  const lastPage = Math.ceil(results.cars.length/pageSize);
  function pageHref(number) {
    const params = new URLSearchParams(filters);
    if (number>1) params.set('page',number);
    return '/biler/'+(params.size ? '?'+params : '');
  }
  const unique = key => [...new Set(data.cars.map(c=>c[key]))].sort((a,b)=>a.localeCompare(b,'nb'));
  const choice = (name,label,items,zero) => select(name,label,items,zero,filters[name]);
  const checked = name => filters[name]==='1' ? ' checked' : '';
  const savedOnly = filters.saved==='1';
  return `<section class="wrap page-head" id="catalog-heading">${breadcrumb([null,savedOnly?'Lagrede biler':'Finn bil'])}<h1>${savedOnly?'Lagrede biler':'Finn nybil'}</h1></section>
  <div class="wrap catalog-layout">
  <aside class="filters panel" aria-label="Bilsøk og filtre">
    <div class="filter-head"><h2>${icon('sliders',19)} Filtre</h2><button type="button" class="plain reset-options" data-reset-options hidden>Nullstill filtre</button></div>
    <form id="filters" action="/biler/" method="get">
    <div class="filter-search">
      <label><span>Søk etter bil</span><input type="search" name="q" value="${e(filters.q)}" placeholder="Merke eller modell" maxlength="160"></label>
      <button class="button light mobile-filter" type="button" id="mobile-filter" aria-haspopup="dialog" aria-controls="filter-options" hidden>${icon('sliders',19)} <span>Filtre</span></button>
    </div>
    <div id="desktop-filters"><div class="filter-options">
    ${numberFilter('priceMin','Minstepris (kr)','F.eks. 250 000',25000000,[250000,350000,450000,600000],filters.priceMin,'price-range-error')}
    ${numberFilter('price','Makspris (kr)','F.eks. 350 000',25000000,[250000,300000,350000,400000,500000,650000,1000000,1500000,2000000,3000000],filters.price,'price-range-error')}
    <p class="filter-error" id="price-range-error" role="status"${badPrice?'':' hidden'}>${priceRangeError}</p>
    <label class="check-label"><input type="checkbox" name="estimate" value="1"${checked('estimate')}> Ta med priser som må bekreftes</label>
    ${choice('brand','Bilmerke',unique('brand'),'Alle merker')}
    <label class="check-label"><input type="checkbox" name="china" value="1"${checked('china')}> Kinesiske elbilmerker</label>
    ${choice('body','Biltype',unique('body'),'Alle biltyper')}
    ${choice('fuel','Drivstoff',unique('fuel'),'Alle drivstoff')}
    ${choice('drive','Drivhjul',unique('drive'),'Alle drivhjul')}
    ${numberFilter('range','Min. elrekkevidde (km)','F.eks. 400',1500,[300,400,450,500,600],filters.range)}
    ${numberFilter('winterRange','Min. målt vinterrekkevidde (km)','F.eks. 300',1500,[200,250,300,350,400],filters.winterRange,'winter-range-note')}
    <p class="note" id="winter-range-note">Viser varianter med egen måling fra en vintertest.</p>
    <details class="more-filters"${filters.boot || filters.seats || filters.tow ? ' open' : ''}><summary>Plass og tilhenger</summary><div class="filter-group">
    ${choice('boot','Min. bagasjerom',[[300,'300 l'],[400,'400 l'],[450,'450 l'],[500,'500 l'],[600,'600 l']],'Alle størrelser')}
    ${choice('seats','Min. seter',[4,5,6,7],'Alle seter')}
    ${choice('tow','Min. tilhengervekt',[[500,'500 kg'],[750,'750 kg'],[1200,'1 200 kg'],[1500,'1 500 kg'],[2000,'2 000 kg']],'Alle vekter')}</div></details>
    <details class="more-filters service-filter" id="service-filter"${hasServiceFilters(filters) ? ' open' : ''}>
      <summary><span>${icon('calendar',17)} Serviceintervall</span><small data-service-count${hasServiceFilters(filters)?'':' hidden'}>${hasServiceFilters(filters)?serviceFilterCount(filters)+' valgt':''}</small></summary>
      ${serviceFilterFields(filters,{presetsHidden:true})}
    </details>
    <details class="more-filters"${filters.availability || checked('offer') || checked('rate') || checked('verified') ? ' open' : ''}><summary>Pris og tilgjengelighet</summary><div class="filter-group">
    ${choice('availability','Salgsstatus',[['I salg','I salg · bestilling og lager'],...unique('availability')],'Alle salgsstatuser')}
    <label class="check-label"><input type="checkbox" name="offer" value="1"${checked('offer')}> Kun biler med kampanje</label>
    <label class="check-label"><input type="checkbox" name="rate" value="1"${checked('rate')}> Kun med kampanjerente</label>
    <label class="check-label"><input type="checkbox" name="verified" value="1"${checked('verified')}> Kun priser sjekket hos bilmerket</label>
    </div></details>
    <label class="check-label saved-filter"><input type="checkbox" name="saved" value="1"${checked('saved')}> Kun mine favoritter</label>
    <div class="purchase-actions" data-catalog-fallback><button class="button dark" type="submit">Bruk filtre</button><a class="text-link" href="/biler/">Nullstill filtre</a></div>
    </div></div>
    <dialog class="filter-dialog" id="filter-options" aria-labelledby="filter-dialog-title">
      <header><h2 id="filter-dialog-title">Filtrer biler</h2><button class="icon-button light" id="close-filters" type="button" aria-label="Lukk filtre" autofocus>${icon('close')}</button></header>
      <div id="mobile-filters"></div>
      <footer><button type="button" class="button light" data-reset-options hidden>Nullstill filtre</button>
      <button class="button dark" type="button" id="apply-filters"><span aria-live="polite">Vis treff</span> ${icon('arrow',17)}</button></footer>
    </dialog></form>
  </aside>
  <section class="results" aria-label="Søkeresultater">
    <div id="quick-filters" class="quick-filters" role="group" aria-label="Hurtigfiltre" hidden>${quickFilters.map(([name,value,label,symbol])=>
      `<button type="button" data-filter-name="${name}" data-filter-value="${e(value)}" aria-pressed="false">${icon(symbol,16)} ${label}</button>`).join('')}</div>
    <div class="result-bar"><div><h2 id="results-count" tabindex="-1" aria-live="polite">${badPrice?'Sjekk prisintervallet':resultCount(results)}</h2><p id="results-description">${e(badPrice?priceRangeError:resultDescription(filters))}</p></div>
      <button type="button" class="button light small" id="save-search" hidden>Lagre søket</button></div>
    <div id="filter-tags" class="filter-tags"></div>
    <div class="catalog-display">
      <details class="catalog-display-options"><summary>Vis og sorter ${icon('chevron',16)}</summary>
        <div class="result-tools"><label>Vis <select name="show" form="filters">${option('','Automatisk',filters.show)}${option('models','Én per modell',filters.show)}${option('variants','Alle varianter',filters.show)}</select></label><label>Sorter <select name="sort" form="filters">${Object.entries(catalogSorts).map(([key,label])=>option(key,label,filters.sort || 'featured')).join('')}</select></label>
        <label>Fremhev på bilkort<select name="highlight" form="filters">${option('','Standard',filters.highlight)}${Object.entries(catalogHighlights).map(([key,label])=>option(key,label,filters.highlight)).join('')}</select></label></div>
      </details>
      <button type="button" class="plain" id="show-variants" hidden></button>
      <a class="text-link catalog-saved-link" id="catalog-saved-link" href="/lagret/"${savedOnly?'':' hidden'}>Åpne Lagret</a>
    </div>
    <div class="cards catalog-cards" id="results-grid">${results.cars.length ? results.cars.slice(offset,offset+pageSize).map(car=>carCard(car,data,false,'price','',resultHighlight(filters),Boolean(filters.winterRange))).join('') : badPrice ? '' : '<div class="empty panel"><h2>Ingen treff</h2><p>Prøv en annen modell eller juster filtrene.</p></div>'}</div>
    <div class="show-more" id="show-more" hidden><p id="catalog-progress"></p><button type="button" class="button light"><span>Vis flere biler</span> ${icon('chevron',17)}</button></div>
    ${lastPage>1 ? `<nav class="show-more catalog-pages" aria-label="Sider med bilresultater" data-catalog-fallback>
      ${page>1 ? `<a class="button light" rel="prev" href="${e(pageHref(page-1))}">Forrige side</a>` : ''}
      <span>Side ${page} av ${lastPage}</span>
      ${page<lastPage ? `<a class="button light" rel="next" href="${e(pageHref(page+1))}">Neste side</a>` : ''}
    </nav>` : ''}</section></div>`;
}

export function savedPage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Lagret'])}<h1>Lagret</h1></section>
  <noscript><div class="wrap panel purchase-form"><p>Slå på JavaScript for å åpne biler, søk og beregninger som er lagret i denne nettleseren.</p><a class="button dark" href="/biler/">Finn biler</a></div></noscript>
  <div class="wrap section snug saved-workspace" id="saved-workspace" hidden>
    <a class="panel saved-resume" id="saved-resume" hidden><span><strong></strong><small></small></span>${icon('arrow',20)}</a>
    <section aria-labelledby="saved-cars-title">
      <div class="section-heading"><h2 id="saved-cars-title" tabindex="-1">Lagrede biler</h2><a class="button light small" id="saved-find-more" href="/biler/" hidden>Finn flere biler</a></div>
      <div class="cards catalog-cards" id="saved-grid"></div>
      <p class="source-meta" id="saved-missing-cars" hidden>Noen lagrede varianter er ute av katalogen. De følger med i sikkerhetskopien.</p>
    </section>
    <section id="saved-other-notes" aria-labelledby="saved-notes-title" hidden>
      <div class="section-heading"><h2 id="saved-notes-title">Notater fra andre biler</h2></div>
      <div class="panel saved-searches" id="saved-notes-list"></div>
    </section>
    <section id="lagrede-sok" aria-labelledby="saved-search-title">
      <div class="section-heading"><h2 id="saved-search-title" tabindex="-1">Lagrede søk</h2></div>
      <div class="panel saved-searches" id="saved-searches"></div>
    </section>
    <details class="panel saved-backup" id="saved-backup"><summary>Sikkerhetskopi</summary>
      <p>Ta med lagrede biler, sammenligning og søk til en annen enhet.</p>
      <label class="check-label"><input id="backup-private" type="checkbox"> Ta med prøvekjøring, notater og forhandlertilbud</label>
      <div class="purchase-actions"><button type="button" class="button dark small" id="backup-export">Lagre fil</button><button type="button" class="button light small" id="backup-import">Importer fil</button></div>
      <input type="file" id="backup-file" accept=".json,application/json" hidden><p id="backup-status" role="status"></p></details>
  </div>`;
}
export function resultCount(results) {
  const total = results.cars.length;
  return total+' '+(results.byModel ? total===1?'modell':'modeller' : total===1?'variant':'varianter');
}
export function resultDescription(filters) {
  return (filters.price || filters.priceMin) && !filters.estimate ? 'Prisfilteret bruker priser sjekket de siste 30 dagene.' : '';
}

export function specValue(car, spec) {
  if (spec.key==='servicePlan') return servicePlanFor(car);
  const value = car[spec.key];
  const chargeable = car.fuel === 'Elbil' || car.fuel === 'Ladbar hybrid';
  const inapplicable = (!chargeable && ['range','charging','chargeMinutes','acCharging','energyUse'].includes(spec.key)) || (car.fuel === 'Elbil' && spec.key === 'fuelUse');
  return value == null ? (inapplicable ? 'Ikke relevant' : 'Ikke oppgitt') : spec.unit == null ? value : measure(value,spec.unit);
}
function specGroups(car) {
  const technicalSpecs = specs.filter(spec=>spec.group!=='Service');
  return [...new Set(technicalSpecs.map(spec=>spec.group))].map(group=>`<div class="spec-group"><h3>${e(group)}</h3><dl class="spec-list">${technicalSpecs.filter(spec=>spec.group===group).map(spec=>'<div><dt>'+e(spec.label)+'</dt><dd>'+e(specValue(car,spec))+'</dd></div>').join('')}</dl></div>`).join('');
}

function equipmentSection(car) {
  const items = car.equipment || [];
  const included = items.filter(item=>item.status==='standard');
  const extra = items.filter(item=>item.status==='extra');
  const unavailable = items.filter(item=>item.status==='unavailable');
  const describe = item => `<span><strong>${e(item.label)}</strong>${item.detail?'<small>'+e(item.detail)+'</small>':''}</span>`;
  const lists = [
    included.length ? `<div><h3>Følger med</h3><ul class="equipment-list">${included.map(item=>'<li>'+icon('check',18)+describe(item)+'</li>').join('')}</ul></div>` : '',
    extra.length ? `<div><h3>Kan legges til</h3><ul class="equipment-list">${extra.map(item=>{
      if (item.price == null) return '<li>'+describe(item)+'<small>Pris hos forhandler</small></li>';
      return `<li><label><input type="checkbox" form="car-purchase" name="utstyr" value="${e(item.id)}" disabled>${describe(item)}<strong class="equipment-price">+ ${nok(item.price)}</strong></label></li>`;
    }).join('')}</ul></div>` : ''
  ];
  return `<section id="utstyr" class="vehicle-section" aria-labelledby="utstyr-tittel"><div class="section-heading"><div>
    <h2 id="utstyr-tittel">Utstyr og tilvalg</h2><p>${items.length?'Utvalgte punkter for '+e(car.trim)+'.':'Sjekk standardutstyr og priser på tilvalg for denne varianten.'}</p></div></div>
    ${items.length ? `<div class="equipment-grid">${lists.join('')}</div>${unavailable.length?'<p class="note">Ikke tilgjengelig i prislisten: '+unavailable.map(item=>e(item.label)).join(', ')+'.</p>':''}
    <p class="note">${external(car.equipmentSource,'Se utstyrskilden')} · Kontrollert ${dateLabel(car.equipmentChecked)}</p>` :
    `<div class="panel equipment-empty"><p>Vi har ingen bekreftet utstyrsliste for denne varianten ennå.</p>${external(car.maker,'Sjekk utstyr hos bilmerket')}</div>`}
    ${extra.some(item=>item.price!=null) ? '<a class="text-link equipment-total-link" href="#din-pris">Se prisen med valgte tilvalg '+icon('arrow',16)+'</a>' : ''}</section>`;
}

export function purchaseSummary(car,price,offer,selection) {
  if (car.price==null && price.value==null) return `<p><strong>Norsk pris avventes</strong></p>
    <p>Be om skriftlig pris med batteri og levering før du beregner kostnadene.</p>
    <p class="source-meta">${external(car.source,'Se modellkilden')} · ${dateLabel(car.checked)}</p>`;
  const total = priceWithAdditions(price.value,selection);
  const loan = campaignPreview(offer,price.value,selection);
  const deliveryReference = car.deliveryContext && price.label!=='Kampanjepris' ? car.deliveryContext : '';
  const rows = [
    ...(selection.added ? [[price.label,nok(price.value)]] : []),
    ...(selection.equipment.length ? [['Valgte tilvalg',nok(selection.extras)]] : []),
    ...(selection.additional != null ? [['Andre tillegg',nok(selection.additional)]] : []),
    ...(selection.delivery != null ? [['Ekstra levering',nok(selection.delivery)]] : [])
  ];
  return `${rows.length?'<dl class="purchase-costs">'+rows.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${value}</dd></div>`).join('')+'</dl>':''}
    <div class="purchase-total${rows.length?'':' purchase-total-base'}"><span>${e(selection.added ? 'Anslått pris med tillegg' : price.label)}</span><strong>${total==null?'Pris avventes':nok(total)}</strong></div>
    <p class="source-meta">${e(priceProvenance(price))} · ${external(price.source,'Priskilde')}</p>
    <p class="note">${deliveryReference?e(deliveryReference):'Sjekk hva prisen dekker av levering og avgifter.'}${selection.added?' Bekreft samlet pris, avgifter og kombinasjon av tilvalg hos forhandleren.':''}</p>
    ${loan ? `<div class="purchase-loan"><p><strong>${pct(offer.rate)} nominell kampanjerente</strong> · Til ${dateLabel(offer.end)}</p>
      <dl class="purchase-costs">${loan.price!==total?`<div><dt>Bilpris med kampanjelån</dt><dd>${nok(loan.price)}</dd></div>`:''}<div><dt>Første ${loan.quote.phases[0].months} mnd.</dt><dd>${nok(loan.quote.phases[0].amount)}/mnd.</dd></div>
      ${loan.quote.phases[1]?`<div><dt>Deretter i ${loan.quote.phases[1].months} mnd.</dt><dd>${nok(loan.quote.phases[1].amount)}/mnd.</dd></div>`:''}
      <div><dt>${loan.quote.missingFees?'Sum med kjente gebyrer':'Totalt med lån'}</dt><dd>${nok(loan.quote.total)}</dd></div></dl>
      <p class="source-meta">Regneeksempel med ${nok(loan.deposit)} i egenkapital. Renten kan endres. ${loan.quote.missingFees?'Gebyrer mangler. ':''}${offer.financePrice==null?'Bruker oppført bilpris. ':''}${selection.added?'Forutsetter at tilleggene kan finansieres i kampanjen.':''}</p></div>` : ''}
    <a class="button dark purchase-cta" href="${e(purchaseLoanLink(car,offer,selection))}">${offer?'Sammenlign lån':'Beregn lån'} ${icon('arrow',17)}</a>`;
}

export function carDetail(car,data) {
  const price = marketPrice(car,data.offers);
  const offers = carOffers(data,car.id);
  const rate = offers.find(offer=>offer.kind==='Rente' && offer.verified) || offers.find(offer=>offer.kind==='Rente');
  const purchaseCar = Object.fromEntries(['id','price','priceType','priceUntil','verified','checked','source','deliveryContext'].map(key=>[key,car[key]]));
  purchaseCar.equipment = car.equipment?.filter(item=>item.status==='extra' && Number.isFinite(item.price))
    .map(({id,status,price})=>({id,status,price}));
  const purchaseData = JSON.stringify({car:purchaseCar,offers:data.offers.filter(offer=>offer.car===car.id && !offer.archived && ['Pris','Rente'].includes(offer.kind))}).replaceAll('<','\\u003c');
  const alternatives = data.cars.filter(c=>c.model===car.model && c.brand===car.brand && c.id!==car.id);
  const chargeable = car.fuel==='Elbil' || car.fuel==='Ladbar hybrid';
  const quickFacts = [
    chargeable ? ['range','Elrekkevidde (WLTP)',car.range,'km'] : ['range','Forbruk (WLTP)',car.fuelUse,'l/100 km'],
    ['drive','Drivhjul',car.drive],
    ['boot','Bagasjerom',car.boot,'l'],
    ['tow','Tilhenger med brems',car.tow,'kg']
  ];
  return `<div class="wrap vehicle-page"><script id="vehicle-purchase-data" type="application/json">${purchaseData}</script>${breadcrumb(['/biler/','Finn bil'],[null,carTitle(car)])}
   <div class="vehicle-layout"><section class="vehicle-intro detail-info">
    <p class="eyebrow">${e(car.fuel)} · ${e(car.availability)}</p><h1>${e(carTitle(car))}</h1><p class="detail-trim">${e(car.trim)}</p>
    <a class="mobile-price" href="#din-pris"><span><strong>${price.value==null?'Pris avventes':nok(price.value)}</strong>
      ${price.value==null?'':'<small>'+e(price.verified?price.label:priceStatus(price))+'</small>'}</span><span class="mobile-price-label">Pris og lån ${icon('arrow',16)}</span></a>
    ${car.image?'<figure class="detail-media">'+carImage(car,'cover',true)+(illustrated(car)?'<figcaption>Modellillustrasjon. Utstyr og utseende kan avvike.</figcaption>':car.imageSource?'<figcaption>'+external(car.imageSource,'Bildekilde')+'</figcaption>':'')+'</figure>':''}
    ${vehicleGallery(car.gallery)}
    <dl class="vehicle-facts">${quickFacts.map(([symbol,label,value,unit])=>`<div><dt>${icon(symbol,17)} ${label}</dt><dd>${value==null?'Ikke oppgitt':e(unit?measure(value,unit):value)}</dd></div>`).join('')}</dl>
    <div class="detail-actions"><button class="button light" type="button" data-compare="${car.id}" aria-pressed="false">${icon('compare',17)} Sammenlign</button><button class="button light" type="button" data-fav="${car.id}" aria-pressed="false">${icon('heart',18)} Favoritt</button></div>
    ${alternatives.length ? `<details class="variant-list"><summary>Bytt variant <small>${alternatives.length} ${alternatives.length===1?'annen utgave':'andre utgaver'}</small> ${icon('chevron',17)}</summary>
      <div class="variant-choices">${alternatives.map(other=>{
        const otherPrice=marketPrice(other,data.offers);
        return `<a href="${carHref(other.id)}"><span>${e(other.trim)}<small>${e(other.drive)}</small></span>
        <span><strong>${otherPrice.value==null?'Pris avventes':nok(otherPrice.value)}</strong>${otherPrice.value!=null && !otherPrice.verified?'<small>Må bekreftes</small>':''}</span>${icon('arrow',16)}</a>`;
      }).join('')}</div>
    </details>` : ''}
    ${car.summary?'<p class="vehicle-description">'+e(car.summary)+'</p>':''}
    <nav class="vehicle-links" aria-label="På denne bilsiden"><a href="#service">Service</a><a href="#utstyr">Utstyr</a><a href="#spesifikasjoner">Spesifikasjoner</a>${winterTestFor(car)?'<a href="#vintertest">Vintertest</a>':''}${offers.length?'<a href="#kampanjevilkar">Kampanjevilkår</a>':''}</nav>
   </section>
   <aside class="panel purchase-box" id="din-pris" aria-labelledby="purchase-title"><h2 id="purchase-title">Pris og finansiering</h2>
    <div id="purchase-summary" aria-live="polite">${purchaseSummary(car,price,rate,purchaseSelection(car,new URLSearchParams()))}</div>
    <form id="car-purchase"${car.price==null && price.value==null ? ' hidden' : ''}><details><summary>Legg inn egne tillegg</summary><div class="loan-fields">
     <label>Andre tillegg (kr)<input type="number" inputmode="numeric" min="0" max="${maxPurchaseAddition}" name="tillegg" placeholder="F.eks. vinterhjul" disabled></label>
     <label>Ekstra levering (kr)<input type="number" inputmode="numeric" min="0" max="${maxPurchaseAddition}" name="levering" placeholder="Beløp fra forhandler" disabled></label>
     </div><p class="note" id="purchase-input-hint" hidden>Skriv et helt beløp mellom 0 og ${nok(maxPurchaseAddition)}.</p></details></form>
    <a class="text-link vehicle-cost-link" href="${e(purchaseOwnershipLink(car))}">Beregn eierkostnad ${icon('arrow',16)}</a>
   </aside>
   <div class="vehicle-sections">${servicePanel(car,car.serviceSource?external(car.serviceSource,'Se servicekilden'):'',icon('calendar',21))}
    ${equipmentSection(car)}
    ${winterTestFor(car)?winterComparison([car]):''}
    ${offers.length ? `<section id="kampanjevilkar" class="vehicle-section"><div class="section-heading"><div><h2>Kampanjevilkår</h2><p>Sjekk hvilke tilbud som kan kombineres.</p></div></div>
    <div class="offer-list">${offers.map(offer=>offerCard(offer,car,price)).join('')}</div></section>` : ''}
    <section id="spesifikasjoner" class="vehicle-section"><div class="section-heading"><h2>Spesifikasjoner</h2></div>
    <div class="spec-groups">${specGroups(car)}</div><details class="disclosure spec-sources"><summary>Kilder til spesifikasjonene</summary><ul>
    <li>${external(car.specSource || car.source,'Tekniske spesifikasjoner')}</li>${car.dimensionsSource?'<li>'+external(car.dimensionsSource,'Bilens mål')+'</li>':''}${car.chargeTimeSource?'<li>'+external(car.chargeTimeSource,'Hurtigladetid')+'</li>':''}</ul></details></section>
    <div class="vehicle-more">${external(car.maker,'Se hos bilmerket')}${car.note?'<p class="note">'+e(car.note)+'</p>':''}</div>
   </div></div>
   ${alternatives.length?'<section id="andre-utgaver" class="section"><div class="section-heading"><h2>Andre utgaver</h2><a class="button light" href="/sammenlign/?biler='+[car,...alternatives.slice(0,2)].map(item=>item.id).join(',')+'">Sammenlign utgaver</a></div><div class="cards">'+alternatives.map(c=>carCard(c,data)).join('')+'</div></section>':''}</div>`;
}
export function offerCard(offer,car,price,preview=false) {
  const rate = offer.kind === 'Rente';
  const isPrice = offer.kind === 'Pris';
  const evidence = priceEvidence(offer);
  return `<article class="offer-card panel"><div class="offer-main">
  ${preview && car.image ? '<a class="offer-preview" href="'+carHref(car.id)+'">'+carImage(car,'thumb')+'</a>' : ''}
  <span class="badge tone">${e(offer.kind === 'Utstyr' ? 'Kjøpsvilkår' : offer.kind === 'Rente' ? 'Billån' : 'Kontanttilbud')}</span>
  <h3><a href="${carHref(car.id)}">${e(offer.title)}</a></h3><p class="offer-variant">${e(carTitle(car))} · ${e(car.trim)}</p>
  ${rate ? `<div class="offer-rate"><p class="offer-price">${pct(offer.rate)}</p>
    <p>Nominell rente i ${offer.months} måneder · deretter ${pct(offer.afterRate)}</p>
    <p>Effektiv rente i eksemplet ${pct(offer.effective)}</p></div>` : isPrice ? '<p class="offer-price">'+e(nok(offer.price))+'</p>' : ''}
  ${rate ? `<dl class="offer-facts offer-terms"><div><dt>Oppført kontantpris</dt><dd>${price.value==null?'Avventes':nok(price.value)}</dd>${price.value!=null&&!price.verified?'<small>Må bekreftes</small>':''}</div><div><dt>Bilpris med kampanjelån</dt><dd>${offer.financePrice==null?'Må bekreftes':nok(offer.financePrice)}</dd></div><div><dt>Minste egenkapital</dt><dd>${pct(offer.minDeposit)}</dd></div></dl>` : ''}
  <p class="source-meta offer-status">${icon('calendar',16)} Til <time datetime="${e(offer.end)}">${dateLabel(offer.end)}</time> · ${e(evidence.verified?'Sjekket hos bilmerket':'Vilkår må bekreftes')}</p>
  ${rate ? '<div class="offer-actions"><a class="button light small" href="/finansiering/?bil='+car.id+'&amp;tilbud='+offer.id+'">Regn på lånet</a></div>' : ''}
  <details class="disclosure offer-disclosure"><summary>Kilde og vilkår</summary><p>${e(offer.terms)}</p>
  <p class="source-meta">Kontrollert ${dateLabel(offer.checked)}${evidence.stale?' · Mer enn 30 dager siden':''}</p>${external(offer.source,'Se vilkårene hos kilden')}</details></div></article>`;
}

export function campaignList(offers,cars,allOffers) {
  const groups=new Map();
  for (const offer of offers) {
    const car=cars.get(offer.car);
    const key=JSON.stringify([carTitle(car),offer.title,offer.kind,offer.source,offer.start,offer.end]);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({car,offer});
  }
  return [...groups.values()].map(group=>{
    if (group.length===1) return offerCard(group[0].offer,group[0].car,marketPrice(group[0].car,allOffers),true);
    const {offer}=group[0];
    const prices=group.map(({offer})=>offer.price);
    const rates=new Set(group.map(({offer})=>offer.rate));
    const subtitle=offer.kind==='Pris' ? 'Fra '+nok(Math.min(...prices)) : offer.kind==='Rente' && rates.size===1
      ? pct(offer.rate)+' nominell rente' : '';
    return '<details class="panel campaign-group"><summary>'+(group[0].car.image?carImage(group[0].car,'thumb'):'')+'<span><strong>'+e(offer.title)+'</strong><span>'+
      (subtitle?e(subtitle)+' · ':'')+'Til <time datetime="'+e(offer.end)+'">'+dateLabel(offer.end)+'</time></span></span>'+
      '<span class="badge tone">'+group.length+' varianter</span>'+icon('chevron',17)+'</summary><div class="offer-list">'+
      group.map(({car,offer})=>offerCard(offer,car,marketPrice(car,allOffers))).join('')+'</div></details>';
  }).join('');
}

export function campaigns(data) {
  return `<section class="wrap page-head">${breadcrumb([null,'Kampanjer'])}<h1>Nybilkampanjer</h1><p>Sammenlign kontanttilbud og kampanjelån.</p></section>
   <section class="wrap section snug"><div class="tabs" id="offer-tabs" aria-label="Filtrer tilbud"><button type="button" data-offer-kind="" aria-pressed="true">Alle tilbud</button><button type="button" data-offer-kind="Rente" aria-pressed="false">Billån</button><button type="button" data-offer-kind="Pris" aria-pressed="false">Kontanttilbud</button><button type="button" data-offer-kind="Utstyr" aria-pressed="false">Kjøpsvilkår</button></div>
   <div class="campaign-controls" id="campaign-controls" hidden><label class="check-label"><input id="offer-saved" type="checkbox"> For mine lagrede biler</label>
   <label>Sorter <select id="offer-sort"><option value="">Standard</option><option value="expiry">Utløper først</option></select></label></div>
   <p class="status-label" id="offer-count" aria-live="polite"></p><div class="offer-list" id="offer-list">${campaignList(data.offers.filter(o=>carOffers(data,o.car).includes(o)),new Map(data.cars.map(car=>[car.id,car])),data.offers)}</div></section>`;
}
export const publishedArticles = data => data.articles.filter(a=>a.published).sort((a,b)=>b.date.localeCompare(a.date));
const articleImage = article => article.image || '/media/fjord.webp';
const articleIllustration = image => image==='/media/fjord.webp' || /\/media\/(?:modell-|nyhetsillustrasjon-)/.test(image);
const articleMeta = article => `<p class="article-date"><span class="article-category">${e(article.category)}</span> <time datetime="${e(article.date)}">${dateLabel(article.date)}</time></p>`;

export function articleCard(a) {
  const image=articleImage(a);
  return `<article class="article-card panel" data-article-category="${e(a.category)}"><div class="article-media${illustrated(a)?' article-model-media':''}">
    <img src="${e(asset(image))}" alt="" width="800" height="450" loading="lazy">${articleIllustration(image)?'<span class="article-image-label">Illustrasjon</span>':''}</div>
    <div class="article-content">${articleMeta(a)}<h3><a href="${articleHref(a.id)}">${e(a.title)} ${icon('arrow',16)}</a></h3><p>${e(a.summary)}</p></div></article>`;
}
export function news(data) {
  return `<section class="wrap page-head">${breadcrumb([null,'Nyheter'])}<h1>Nyheter og kjøpsråd</h1></section>
  <section class="wrap section snug"><div class="tabs" id="news-tabs" role="group" aria-label="Nyhetskategorier" hidden>${['Alle','Nye biler','Kampanjer','Kjøpsråd','Marked'].map((label,i)=>'<button data-news-kind="'+(i?label:'')+'" type="button" aria-pressed="'+!i+'">'+label+'</button>').join('')}</div><p class="visually-hidden" id="news-status" role="status"></p><div class="cards" id="news-list">${publishedArticles(data).map(articleCard).join('')}</div><p class="panel empty" id="news-empty" hidden>Ingen artikler i denne kategorien.</p></section>`;
}
export function articleDetail(a,data) {
  const image=articleImage(a);
  const caption=[articleIllustration(image) ? 'Illustrasjon' : '', a.image && a.imageSource ? external(a.imageSource,'Bildekilde') : ''].filter(Boolean).join(' · ');
  return `<section class="wrap page-head">${breadcrumb(['/nyheter/','Nyheter'],[null,a.title])}</section>
  <article class="wrap article-detail" data-article-category="${e(a.category)}">${articleMeta(a)}<h1>${e(a.title)}</h1><p class="lead">${e(a.summary)}</p>
  <figure><img src="${e(asset(image))}" width="1160" height="500" alt="">${caption?'<figcaption>'+caption+'</figcaption>':''}</figure>
  <div class="prose">${a.body.map(p=>'<p>'+e(p)+'</p>').join('')}${a.sources.length ? '<h2>Kilder</h2><ul>'+a.sources.map(s=>'<li>'+external(s.url,s.label)+'</li>').join('')+'</ul>' : ''}</div></article>
  ${a.related.length ? '<section class="wrap section"><div class="section-heading"><h2>Biler i artikkelen</h2></div><div class="cards" id="article-cars">'+a.related.map(id=>carCard(data.cars.find(c=>c.id===id),data)).join('')+'</div></section>' : ''}`;
}
export function comparisonOverview(cars, prices) {
  const differences = comparisonFacts(cars,prices).slice(0,3).map(({label,car,difference})=>
    `<div><dt>${label}</dt><dd><strong>${difference}</strong><span>${e(carTitle(car)+' · '+car.trim)}</span></dd></div>`).join('');
  const note = comparisonPriceNote(cars,prices);
  return differences || note ? `<section class="panel decision-panel" aria-labelledby="compare-overview-title"><h2 id="compare-overview-title">Viktige forskjeller</h2>${differences?'<dl class="decision-facts">'+differences+'</dl>':''}${note?'<p class="note compare-price-note">'+e(note)+'</p>':''}</section>` : '';
}

export function comparisonDimensions(cars) {
  if (!cars.some(car=>car.lengthMm || car.mirrorWidthMm)) return '';
  const measured = cars.filter(car=>car.lengthMm && car.mirrorWidthMm);
  const maxLength = Math.max(...measured.map(car=>car.lengthMm));
  return `<div class="panel compare-dimensions"><h2>Størrelse og garasjesjekk</h2>
    <fieldset class="garage-fields" aria-describedby="garage-help"><legend>Mål plassen du har</legend>
      <p id="garage-help">Fyll inn ett eller begge mål. Mål bredden på det smaleste punktet.</p>
      <div class="garage-inputs">
        <label>Ledig lengde (cm)<input type="number" inputmode="decimal" min="0.1" step="0.1" placeholder="470" data-garage-field="length"></label>
        <label>Smaleste bredde (cm)<input type="number" inputmode="decimal" min="0.1" step="0.1" placeholder="205" data-garage-field="width"></label>
      </div>
      <p>Med speilene ute. Husk takhøyde, svingrom og døråpning.</p>
    </fieldset>
    <ul>${cars.map(car=>`<li>
      <strong>${e(carTitle(car))}</strong><span>${e(car.trim)}</span>
      ${measured.includes(car) ? `<div class="dimension-scale" aria-hidden="true"><div class="dimension-shape" style="width:${car.lengthMm/maxLength*100}%;aspect-ratio:${car.lengthMm}/${car.mirrorWidthMm}"></div></div>` : ''}
      ${car.lengthMm || car.mirrorWidthMm ? `<span>${[car.lengthMm && measure(car.lengthMm/10,'cm')+' lang',car.mirrorWidthMm && measure(car.mirrorWidthMm/10,'cm')+' bred'].filter(Boolean).join(' · ')}</span>${external(car.dimensionsSource,'Kilde for mål')}` : '<span>Mål ikke oppgitt</span>'}
      <p class="garage-fit" data-garage-car="${e(car.id)}" role="status"></p></li>`).join('')}</ul></div>`;
}

export function comparisonRoute(cars) {
  return cars.filter(car=>car.fuel==='Elbil').length>=2
    ? `<div class="compare-route">${external('https://web.abetterrouteplanner.com/resources/ev-comparison','Sammenlign reisetid og ladestopp i ABRP')}</div>` : '';
}

function winterTestInfo(test) {
  const {series}=test;
  const deviation=test.rangeKm==null || !test.wltpKm || test.estimated ? '' : Math.round((test.rangeKm/test.wltpKm-1)*1000)/10;
  const {range,rangeLabel,charge}=winterResult(test);
  return `<dl class="winter-results"><div><dt>${rangeLabel}</dt><dd>${e(range)}</dd></div>
    <div><dt>Ladetid 10–80 %</dt><dd>${e(charge)}</dd></div></dl>
    <details class="disclosure winter-conditions"><summary>Kilder og testforhold</summary><p>${e(series.label)}</p><dl>
    <div><dt>Testbil</dt><dd>${e(test.variant)}</dd></div>
    ${test.wltpKm?`<div><dt>Testbilens WLTP</dt><dd>${measure(test.wltpKm,'km')}${deviation===''?'':' · '+pct(deviation)+' i testen'}</dd></div>`:''}
    <div><dt>Rekkevidde${series.rangeDate?' · '+dateLabel(series.rangeDate):''}</dt><dd>${e(series.rangeWeather)} ${e(series.rangeMethod)}${test.rangeNote?' '+e(test.rangeNote):''}</dd></div>
    ${test.chargeMinutes!=null && (series.chargeWeather || series.chargeMethod) ? `<div><dt>Ladetest${series.chargeDate?' · '+dateLabel(series.chargeDate):''}</dt><dd>${e(series.chargeWeather)} ${e(series.chargeMethod)}</dd></div>`:''}</dl>
    <ul><li>${external(test.source,'Testtall for modellen'+(series.published?' · publisert '+dateLabel(series.published):''))}</li>${test.rangeSource?`<li>${external(test.rangeSource,test.rangeNote?'Hvorfor testen ble avbrutt':'Testvariant og rekkevidde')}</li>`:''}${series.rangeMethodSource?`<li>${external(series.rangeMethodSource,'Rute og forhold under rekkeviddetesten')}</li>`:''}${series.chargeMethodSource?`<li>${external(series.chargeMethodSource,'Metode og forhold under ladetesten')}</li>`:''}</ul></details>`;
}

function winterImage(car, thumbnail = false) {
  if (!car.image) return '';
  return `<figure class="winter-car-image">${carImage(car,'cover')}${illustrated(car)?'<figcaption>'+(thumbnail?'Illustrasjon':'Modellillustrasjon')+'</figcaption>':''}</figure>`;
}

export function winterPage(data) {
  const carsById=new Map(data.cars.map(car=>[car.id,car]));
  const results=winterTests.map(test=>({test,car:carsById.get(test.carId) || data.cars.find(car=>car.brand===test.brand && car.model===test.model)}))
    .filter(({car})=>car)
    .sort((a,b)=>carTitle(a.car).localeCompare(carTitle(b.car),'nb'));
  const card=({test,car})=>{
    const title=carTitle(car);
    const exact=car.id===test.carId;
    const modelSearch='/biler/?'+new URLSearchParams({q:title,show:'variants'});
    return `<article class="panel winter-car winter-index-card" data-winter-result="${e(title+' '+test.variant)}">
      ${winterImage(car)}<div class="winter-index-content"><h3>${e(title)}</h3>${winterTestInfo(test)}
      <div class="purchase-actions">${exact ? `<a class="button light small" href="${carHref(car.id)}#vintertest">Se varianten<span class="visually-hidden"> ${e(title+' '+car.trim)}</span></a>
        <button class="button subtle small" type="button" data-compare="${e(car.id)}" aria-pressed="false" aria-label="Sammenlign ${e(title+' '+car.trim)}" disabled>${icon('compare',16)} <span data-compare-label>Sammenlign</span></button>`
        : `<a class="text-link" href="${e(modelSearch)}">Se modellens varianter<span class="visually-hidden"> av ${e(title)}</span> ${icon('arrow',16)}</a>`}</div></div></article>`;
  };
  const groups=[
    ['testede-varianter','Testede varianter','',results.filter(({test,car})=>test.carId===car.id)],
    ['andre-testutgaver','Tester av andre utgaver','Resultatene gjelder testbilen.',results.filter(({test,car})=>test.carId!==car.id)]
  ];
  return `<section class="wrap page-head">${breadcrumb([null,'Vintertest'])}<h1>Vintertest av elbiler</h1><p>Rekkevidde og ladetid fra uavhengige tester.</p></section>
    <section class="wrap section snug winter-index" id="winter-index">
    <div class="winter-index-tools" id="winter-index-tools" hidden><label>Søk i vintertestene<input id="winter-index-search" type="search" maxlength="100" placeholder="Merke, modell eller variant" aria-controls="winter-index-results"></label><p id="winter-index-count" role="status" class="source-meta"></p></div>
    <div id="winter-index-results">${groups.map(([id,label,description,items])=>items.length ? `<section class="winter-index-group" data-winter-group aria-labelledby="${id}"><div class="section-heading"><div><h2 id="${id}">${label}</h2>${description?'<p>'+description+'</p>':''}</div></div><div class="cards">${items.map(card).join('')}</div></section>` : '').join('')}</div>
    <p class="panel empty" id="winter-index-empty" hidden>Ingen vintertester passer søket.</p></section>`;
}

export function winterComparison(cars) {
  const electric=cars.filter(car=>car.fuel==='Elbil');
  if (!electric.length) return '';
  const differentTests = differentWinterConditions(electric);
  return `<section id="vintertest" class="panel winter-panel" aria-labelledby="winter-title"><h2 id="winter-title">Vintertest</h2>
    ${differentTests?'<p class="winter-intro">Bilene ble testet under ulike forhold.</p>':''}
    <div class="winter-grid">${electric.map(car=>{
      const test=winterTestFor(car);
      return `<article class="winter-car" data-winter-car="${e(car.id)}">${cars.length>1?winterImage(car,true):''}<div class="winter-car-name"><h3>${e(carTitle(car))}</h3><p class="winter-trim">${e(car.trim)}</p></div>
        ${!test?' <p class="winter-note">Ingen registrert vintertest for denne varianten.</p>' : test.carId===car.id ? winterTestInfo(test)
          : `<details class="winter-reference"><summary>Se test av en annen utgave</summary>${winterTestInfo(test)}</details>`}</article>`;
    }).join('')}</div></section>`;
}

export function comparePage() {
  return `<section class="wrap page-head compare-heading">${breadcrumb([null,'Sammenlign'])}<h1>Sammenlign biler</h1><p id="compare-status" role="status">Velg opptil tre varianter for å se hva som skiller dem.</p></section>
  <section class="wrap section snug compare-workspace" aria-label="Bilsammenligning">
    <div class="compare-shortcuts" id="compare-shortcuts" role="group" aria-label="Snarveier i sammenligningen" hidden>
      <button type="button" class="button light small" data-compare-tab="tab-winter" aria-controls="compare-winter">Vintertest</button>
      <button type="button" class="button light small" data-compare-tab="tab-garage" aria-controls="compare-garage">Garasjesjekk</button>
    </div>
    <div id="compare-overview"></div>
    <div class="compare-selection" id="compare-selection" hidden>
      <a class="button dark" id="compare-cost-link" href="/eierkostnad/">Sammenlign eierkostnad ${icon('arrow',16)}</a>
      <ul id="compare-cars" aria-label="Valgte bilvarianter"></ul>
    </div>
    <div class="compare-controls panel" id="compare-controls">
      <label><span id="compare-search-label">Legg til bilvariant</span><input type="search" id="compare-search" placeholder="Merke, modell eller variant" autocomplete="off" aria-controls="compare-options"></label>
      <button class="button light small" type="button" id="compare-cancel" hidden>Avbryt bytte</button>
    </div>
    <div id="compare-options" class="compare-options"></div>
    <button class="button light" type="button" id="compare-share" hidden>Kopier lenke</button>
    <div class="compare-tabs" role="tablist" aria-label="Sammenlign etter tema" id="compare-tabs" hidden>
      <button type="button" role="tab" id="tab-specs" aria-selected="true" aria-controls="compare-specs">Nøkkeltall</button>
      <button type="button" role="tab" id="tab-winter" aria-selected="false" aria-controls="compare-winter" tabindex="-1">Vintertest</button>
      <button type="button" role="tab" id="tab-garage" aria-selected="false" aria-controls="compare-garage" tabindex="-1">Garasjesjekk</button>
    </div>
    <section id="compare-specs" role="tabpanel" aria-labelledby="tab-specs" tabindex="0" hidden>
      <label class="check-label compare-differences" hidden><input type="checkbox" id="compare-differences"> Vis bare forskjeller</label>
      <div id="compare-table"></div>
    </section>
    <section id="compare-winter" role="tabpanel" aria-labelledby="tab-winter" tabindex="0" hidden></section>
    <section id="compare-garage" role="tabpanel" aria-labelledby="tab-garage" tabindex="0" hidden></section>
    <noscript><p>Slå på JavaScript for å sammenligne varianter. <a href="/biler/">Se biloversikten</a>.</p></noscript>
  </section>`;
}
const numberField = (name,label,value,min,max,step='1') => `<label>${label}<input name="${name}" type="number" inputmode="${step==='1'?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" value="${value}"${value===''?' placeholder="Valgfritt"':' required'}></label>`;
export function finance() {
 return `<section class="wrap page-head">${breadcrumb([null,'Finansiering'])}<h1>Beregn billån</h1><p>Se månedsbeløp og totalkostnad med ordinær rente og kampanjerente.</p></section>
 <section class="wrap section snug financing"><form id="loan-form" class="panel loan-form"><h2>Ditt billån</h2><div id="loan-context"></div><div class="loan-fields">
 ${numberField('price','Bilpris (kr)',350000,1,25000000)}
 ${numberField('deposit','Egenkapital (kr)',50000,0,25000000)}
 ${numberField('years','Nedbetalingstid (år)',8,1,15)}
 ${numberField('market','Ordinær nominell rente (%)',7.5,0,40,'0.01')}</div>
 <details class="loan-fees"><summary>Gebyrer på ordinært lån</summary><div class="loan-fields">
 ${numberField('setup','Etableringsgebyr (kr)','',0,50000)}
 ${numberField('monthlyFee','Termingebyr (kr/mnd.)','',0,5000)}</div>
 <label class="check-label finance-toggle"><input name="setupFinanced" type="checkbox"> Legg etableringsgebyret inn i det ordinære lånet</label></details>
 <label class="check-label finance-toggle"><input name="intro" type="checkbox"> Sammenlign med kampanjelån</label>
 <fieldset id="loan-intro" hidden disabled><legend>Vilkår for kampanjelånet</legend>
 <label class="check-label finance-toggle comparable-terms"><input name="matched" type="checkbox" aria-controls="separate-loan-terms"> Samme egenkapital og løpetid for begge lån</label>
 <fieldset id="separate-loan-terms"><legend>Egne tall for kampanjen</legend><div class="loan-fields">
 ${numberField('financeDeposit','Egenkapital (kr)','',0,25000000)}
 ${numberField('financeYears','Løpetid for kampanjen (år)','',1,15)}</div></fieldset>
 <div class="loan-fields">
 ${numberField('financePrice','Bilpris på kampanjelånet (kr)',350000,1,25000000)}
 ${numberField('introRate','Nominell kampanjerente (%)',1.99,0,40,'0.01')}
 ${numberField('introMonths','Måneder med kampanjerente',36,1,120)}
 ${numberField('afterRate','Nominell rente etterpå (%)',7.5,0,40,'0.01')}
 ${numberField('financeSetup','Etableringsgebyr for kampanjen (kr)','',0,50000)}
 ${numberField('financeFee','Termingebyr for kampanjen (kr/mnd.)','',0,5000)}</div>
 <label class="check-label finance-toggle"><input name="financeSetupFinanced" type="checkbox"> Legg kampanjens etableringsgebyr inn i lånet</label>
 <p class="source-meta" id="offer-term-note">Sjekk hvilke løpetider kampanjen gjelder for.</p></fieldset>
 <p class="source-meta">Startverdien 7,5 % er et regneeksempel. Fyll inn 0 bare når tilbudet oppgir at gebyret er 0 kr.</p>
 <a class="text-link loan-result-link" href="#loan-results">Se beregningen ${icon('arrow',16)}</a></form>
 <div><div id="loan-results" class="loan-results" tabindex="-1" aria-live="polite"></div><p class="note">Vi regner på annuitetslån med uendret rente i hver periode. Bankens effektive rente gjelder vilkårene i bankens eget låneeksempel.</p><p><a class="text-link" href="/eierkostnad/">Beregn hva bilen koster å eie ${icon('arrow',16)}</a></p></div></section>`;
}
export function about(data) {
 const variants=data.cars.length;
 const models=new Set(data.cars.map(car=>`${car.brand} ${car.model}`)).size;
 return `<section class="wrap page-head">${breadcrumb([null,'Om guiden'])}<h1>Om Bilkjøpsguiden</h1><p>En nybilguide som gjør det enklere å sammenligne tilbud i Norge.</p></section>
 <section class="wrap section snug"><div class="prose panel about"><h2>Hva dekker guiden?</h2><p>Katalogen inneholder ${models} modeller og ${variants} varianter i Norge. Utvalget oppdateres fortløpende. «Kommende» viser annonserte biler med foreløpige opplysninger. «Avklar med forhandler» betyr at norsk salg eller levering må bekreftes. Biler uten pris faller bort når du setter en makspris. Filteret for kinesiske elbilmerker følger merkeutvalget i den norske markedsoversikten, inkludert MG og Maxus. Produksjonsland alene avgjør ikke om en bil er med. «Lagerbil» betyr at bilmerket eller en merkeforhandler tilbyr varianten så lenge lageret rekker. Forhandleren kan bekrefte om en konkret bil fortsatt er tilgjengelig.</p><h2>Slik leser du oversikten</h2><p>Hver side gjelder én bilvariant. Pris, rekkevidde og utstyr kan endre seg med motor, batteri, utstyrsnivå og modellår. Bildene merket «Illustrasjon» er laget med KI. Form, detaljer, farge og utstyr kan avvike fra bilen du får levert.</p><p>«Sjekket hos bilmerket» betyr at prisen er sjekket mot produsentens, importørens eller en merkeforhandlers opplysninger på den oppgitte datoen. «Pris må bekreftes» brukes ved referansepriser og beregnede priser. «Ikke oppgitt» på bilsiden betyr at vi mangler et tall for varianten.</p>
 <h2>Pris og kampanje</h2><p>En aktiv kontantrabatt vises som kampanjepris. Lånerente, kontantrabatt og andre kjøpsvilkår kan ha ulike krav. <a href="/kampanjer/">Se aktuelle nybilkampanjer</a>. Ved en utløpt kampanje viser vi en kjent alternativ pris når en slik pris er registrert.</p><p>Månedsbeløpet i kalkulatoren er et estimat. Be forhandleren bekrefte samlet pris med frakt, vinterhjul, eventuelle gebyrer og leveringsdato.</p>
 <h2>Data til apper</h2><p>Bilvariantene, kampanjene og de publiserte artiklene er tilgjengelige i et strukturert, versjonert format.</p><ul><li><a href="/api/v1/catalog.json">Åpne katalogdata (JSON)</a></li><li><a href="/api/v1/schema.json">Åpne feltskjema (JSON)</a></li></ul></div></section>`;
}

const supportEmail = 'hei@enkelflyt.no';

export function contact() {
  return `<section class="wrap page-head">${breadcrumb([null,'Hjelp og kontakt'])}<h1>Hjelp med Bilkjøpsguiden</h1><p>Kontakt Enkelflyt AS hvis du trenger hjelp med appen eller finner en feil i guiden.</p></section>
  <section class="wrap section snug"><div class="prose panel about">
    <h2>Kontakt</h2><p><a href="mailto:${supportEmail}">${supportEmail}</a></p>
    <h2>Hvis appen ikke fungerer</h2><p>Oppgi om du bruker iPhone, iPad eller Android, og hva du gjorde rett før feilen. Hold personlige opplysninger, notater og forhandlertilbud utenfor meldingen.</p>
    <h2>Hvis en bilopplysning bør rettes</h2><p>Ta med lenken til bilvarianten og gjerne en kilde til riktig pris, utstyr eller spesifikasjon.</p>
    <p>Les <a href="/personvern/">personvernreglene</a> for nett og mobil.</p>
  </div></section>`;
}

export function privacy() {
  return `<section class="wrap page-head">${breadcrumb([null,'Personvern'])}<h1>Personvern</h1><p>Enkelflyt AS utgir Bilkjøpsguiden. Her ser du hvilke opplysninger som brukes på nett og i appen.</p></section>
  <section class="wrap section snug"><div class="prose panel about">
    <h2>Dette lagres på enheten</h2><p>Appen husker favoritter, lagrede søk, prøvekjøringsnotater, egne tilbud, sammenligninger og kalkulatortall. Du kan slette lagrede søk i biloversikten og tømme notater og tilbud på bilen. Du kan fjerne alle opplysningene ved å slette nettsteddata for Bilkjøpsguiden i nettleserens innstillinger. Nettleseren kan også lagre offentlige sider og katalogen for bruk uten nett.</p>
    <h2>Dette sendes når du bruker guiden</h2><p>Når du åpner en side, mottar serveren forespørselen med adressen og eventuelle søkefiltre i lenken. Cloudflare leverer nettsiden og katalogen på vegne av Enkelflyt AS. Et utvalg av forespørslene inngår i driftslogger i opptil sju dager. Loggene kan inneholde IP-adresse, klienttype, forespurt adresse og svarkode. Vi bruker dem til drift og feilsøking. Selve utregningen skjer på enheten. En delt sammenligningslenke inneholder valgte bilvarianter. Offentlige sider kan brukes uten konto.</p>
    <h2>Appen for iPhone og Android</h2><p>Appen lagrer bilvalg og prøvekjøringsnotater lokalt uten konto. Du kan slette disse under Om guiden i appen. Appen sjekker den offentlige katalogen for oppdateringer uten å sende bilvalgene eller notatene dine. Hvis du åpner kalenderen eller deler en bil, velger du selv om du vil sende eller lagre innholdet.</p>
    <h2>Lenker til bilmerkene</h2><p>Når du åpner en ekstern lenke, gjelder personvernvilkårene hos mottakeren. Redaktører bruker en egen innlogging gjennom Cloudflare Access.</p>
    <h2>Spørsmål om personvern</h2><p>Kontakt Enkelflyt AS på <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>
  </div></section>`;
}

const buyerPaths = [
  { title:'Med et fast budsjett', body:'Sett makspris og sjekk leveringskostnader og vinterhjul før du sammenligner tilbudene.', symbol:'tag', href:'/biler/?price=350000&sort=price', button:'Finn biler under 350 000 kr', detail:['/eierkostnad/','Beregn eierkostnad'] },
  { title:'Til lange turer', body:'Se rekkevidde for den konkrete varianten. Ladetid fra 10 til 80 prosent er ofte mer nyttig enn maksimal ladeeffekt alene.', symbol:'range', href:'/biler/?range=450&sort=range', button:'Finn biler med minst 450 km', detail:['/vintertest/','Se målt vinterrekkevidde'] },
  { title:'Med familie og bagasje', body:'Sjekk antall seter og bagasjerom i normal stilling. Prøvekjør med barnesetene eller utstyret du faktisk bruker.', symbol:'car', href:'/biler/?seats=5&boot=450', button:'Finn biler med plass' },
  { title:'Med tilhenger', body:'Bruk tillatt tilhengervekt med brems for den aktuelle varianten. Be forhandleren bekrefte at bilen kan leveres med hengerfeste.', symbol:'drive', href:'/biler/?tow=1200', button:'Finn biler som trekker minst 1 200 kg' }
];

export function guide() {
  return `<section class="wrap page-head">${breadcrumb([null,'Kjøpsguide'])}<h1>Hva trenger du av bilen?</h1><p>Start med kravene du har i hverdagen. Da blir det lettere å se hvilke modeller som er verdt å prøvekjøre.</p><p><a class="text-link" href="/bilvelger/">Få forslag i bilvelgeren ${icon('arrow',16)}</a></p></section>
    <section class="wrap section snug guide-paths" aria-label="Finn biler ut fra behov">
      ${buyerPaths.map(path=>`<article class="panel need-card"><span class="route-icon">${icon(path.symbol,24)}</span>
        <h2>${e(path.title)}</h2><p>${e(path.body)}</p>
        <a class="text-link" href="${e(path.href)}">${e(path.button)} ${icon('arrow',17)}</a>
        ${path.detail ? `<a class="text-link" href="${e(path.detail[0])}">${e(path.detail[1])} ${icon('arrow',16)}</a>` : ''}
      </article>`).join('')}
    </section>
    <section class="wrap section"><div class="section-heading"><div><h2>Før du signerer</h2><p>Be selgeren bekrefte disse punktene i et skriftlig tilbud.</p></div></div>
    <ol class="panel purchase-list">
      <li><strong>Riktig bilvariant.</strong> Sjekk batteri, drivlinje, utstyrsnivå og modellår.</li>
      <li><strong>Pris levert.</strong> Be om totalsummen med frakt, avgifter og nødvendig utstyr.</li>
      <li><strong>Finansiering.</strong> Se kontantpris, pris med kampanjelån, gebyrer og rente etter kampanjeperioden. <a href="/finansiering/">Sammenlign lån i billånskalkulatoren</a>.</li>
      <li><strong>Leveringsdato og vilkår.</strong> Avklar hva som skjer med prisen hvis levering eller registrering blir forsinket.</li>
      <li><strong>Garanti og service.</strong> Spør etter serviceintervall og pris for planlagt vedlikehold de første årene.</li>
    </ol></section>`;
}
