import { articleHref, carHref, carOffers, carTitle, catalogFilters, dateLabel, listResults, marketPrice, measure, nok, pageSize, pct, priceStatus } from './core.js';
import { specs } from './specs.js';
import { campaignPreview, maxPurchaseAddition, priceWithAdditions, purchaseLoanLink, purchaseSelection } from './purchase.js';

export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const e = esc;
const asset = path => globalThis.bilguideOfflineAssets?.[path] || path;
const paths = {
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
export const logo = (href = '/') => `<a class="brand" href="${href}" aria-label="Bilkjøpsguide – forsiden"><img src="${asset('/logo.svg')}" alt="" width="34" height="34"><span>Bilkjøpsguide</span></a>`;
export const external = (href, label) => `<a class="text-link" href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(label)} ${icon('external',15)}</a>`;
export const navItems = [['/biler/','Finn bil'],['/bilvelger/','Bilvelger'],['/eierkostnad/','Eierkostnad'],['/kampanjer/','Kampanjer'],['/nyheter/','Nyheter']];
const mobileNav = [
  {href:'/biler/',label:'Finn bil',symbol:'search',matches:route=>route==='/' || route.startsWith('/bilvelger/') || route.startsWith('/biler/')},
  {href:'/biler/?saved=1',label:'Lagrede',symbol:'heart',matches:()=>false},
  {href:'/sammenlign/',label:'Sammenlign',symbol:'compare',matches:route=>route.startsWith('/sammenlign/')},
  {href:'/eierkostnad/',label:'Kostnad',symbol:'tag',matches:route=>route.startsWith('/eierkostnad/') || route.startsWith('/finansiering/')}
];
export function frame(page, body) {
  return `<a class="skip" href="#hovedinnhold">Til hovedinnhold</a>
  <header class="header"><div class="wrap header-inner">${logo()}<button class="icon-button mobile-menu" id="menu-button" type="button" aria-label="Åpne meny" aria-expanded="false" aria-controls="nav">${icon('menu')}</button><nav id="nav" class="nav" aria-label="Hovedmeny">${navItems.map(([url,label]) => '<a href="' + url + '"' + (page.path.startsWith(url) ? ' aria-current="page"' : '') + '>' + label + '</a>').join('')}</nav>
  <div class="header-actions"><a class="icon-button saved-nav" href="/biler/?saved=1" aria-label="Favoritter" title="Favoritter">${icon('heart')}<span id="fav-count" class="count-badge" hidden></span></a><a class="button compact light" href="/sammenlign/">${icon('compare',18)} <span>Sammenlign</span><span id="compare-count" hidden></span></a></div></div></header>
  <div id="offline-indicator" class="offline-indicator" role="status" hidden>Frakoblet. Viser lagret innhold.</div><main id="hovedinnhold">${body}</main>
  <footer class="footer"><div class="wrap footer-inner">${logo()}<nav aria-label="Bunnmeny"><a href="/om/">Om guiden og kildene</a><a href="/finansiering/">Lånekalkulator</a><a href="/kjopsguide/">Kjøpsguide</a><a href="/app/">Installer appen</a><a href="/personvern/">Personvern</a></nav><small>Norsk nybilguide · Priser i NOK</small></div></footer>
  <nav class="mobile-dock" aria-label="Hurtignavigasjon">${mobileNav.map(item=>'<a href="'+item.href+'"'+(item.matches(page.path)?' aria-current="page"':'')+'>'+icon(item.symbol,20)+'<span>'+item.label+'</span></a>').join('')}</nav>
  <div id="compare-tray" class="compare-tray" hidden></div><div id="toast" class="toast" role="status" aria-live="polite"></div>`;
}
export function breadcrumb(...items) {
  return `<nav class="crumb" aria-label="Brødsmule">${[['/','Forside'], ...items].map(([href,label],i) => (i ? '<span aria-hidden="true">/</span>' : '') + (href ? '<a href="' + href + '">' + e(label) + '</a>' : '<span aria-current="page">' + e(label) + '</span>')).join('')}</nav>`;
}
export function carImage(car, className = '', eager = false) {
  return car.image ? `<img class="${className}" src="${e(asset(car.image))}" alt="${e(carTitle(car))}" width="800" height="450" loading="${eager ? 'eager' : 'lazy'}" decoding="async">` : `<div class="car-placeholder ${className}" aria-hidden="true">${icon('car',62)}</div>`;
}
export function carCard(car, data, eager = false) {
  const price = marketPrice(car, data.offers);
  const offers = carOffers(data,car.id);
  const rate = offers.find(o => o.kind === 'Rente');
  return `<article class="car-card">
    <div class="car-media${car.image?'':' car-media-compact'}">${car.image ? '<a href="'+carHref(car.id)+'" tabindex="-1" aria-hidden="true">'+carImage(car,'cover',eager)+'</a>' : ''}
    ${rate ? '<span class="badge rate-badge">' + e(pct(rate.rate)) + ' kampanjerente</span>' : price.label === 'Kampanjepris' ? '<span class="badge rate-badge">Kampanjepris</span>' : ''}
    <button type="button" class="icon-button favorite" data-fav="${car.id}" aria-label="Lagre ${e(carTitle(car))} som favoritt" aria-pressed="false">${icon('heart',19)}</button></div>
    <div class="card-content"><div class="car-kicker">${e(car.brand.toUpperCase())} <span>·</span> ${e(car.fuel)}</div>
    <h3><a href="${carHref(car.id)}">${e(carTitle(car))}</a></h3><p class="trim">${e(car.trim)}</p>
    <div class="card-price"><strong>${price.value == null ? 'Pris avventes' : e(nok(price.value))}</strong><span>${price.value == null ? '' : e(price.verified ? price.label : priceStatus(price))}</span></div>
    <div class="mini-facts"><span title="Elektrisk rekkevidde (WLTP)">${icon('range',18)} ${e(measure(car.range,'km'))}</span><span title="Drivhjul">${icon('drive',17)} ${{Forhjulstrekk:'Forhjulstrekk',Bakhjulsdrift:'Bakhjulsdrift',Firehjulstrekk:'Firehjulstrekk'}[car.drive]}</span><span title="${car.fuel==='Elbil' || car.fuel==='Ladbar hybrid' ? 'Maks hurtiglading (DC)' : 'Drivstofforbruk (WLTP)'}">${icon('charge',16)} ${e(car.fuel==='Elbil' || car.fuel==='Ladbar hybrid' ? measure(car.charging,'kW') : measure(car.fuelUse,'l/100 km'))}</span></div>
    <div class="card-actions"><a class="button light small" href="${carHref(car.id)}">Se bilen</a><button class="button subtle small" type="button" data-compare="${car.id}" aria-pressed="false">${icon('compare',17)} Sammenlign</button></div></div></article>`;
}
const shortcutLinks = [
  ['/biler/?price=350000','Under 350 000 kr','tag'],
  ['/biler/?drive=Firehjulstrekk','Firehjulstrekk','drive'],
  ['/biler/?range=450','Minst 450 km','range'],
  ['/biler/?rate=1','Med kampanjerente','charge']
];
export function home(data) {
  const featured = listResults(data,{}).cars.slice(0,3);
  const brands = new Set(data.cars.map(car=>car.brand)).size;
  return `<section class="wrap hero" aria-labelledby="home-title">
  <div class="hero-copy">
    <h1 id="home-title">Finn din<br>neste nybil.</h1>
    <p class="hero-desc">Sammenlign biler, sjekk kampanjer og se hva bilen vil koste deg hver måned.</p>
    <form class="hero-search" action="/biler/" method="get" role="search">
      <label class="visually-hidden" for="hero-q">Søk etter bilmerke, modell eller variant</label>${icon('search',21)}
      <input id="hero-q" name="q" type="search" placeholder="Merke, modell eller variant" maxlength="160">
      <button class="button dark" type="submit">Søk ${icon('arrow',17)}</button>
    </form>
    <div class="hero-shortcuts" aria-label="Hurtigfiltre">${shortcutLinks.map(([url,label,symbol])=>'<a href="'+url+'">'+icon(symbol,16)+e(label)+'</a>').join('')}</div>
    <a class="text-link hero-chooser" href="/bilvelger/">Hjelp meg å velge bil ${icon('arrow',17)}</a>
  </div>
  <figure class="hero-figure"><img src="${asset('/media/fjord.webp')}" alt="" width="1840" height="736" fetchpriority="high"><figcaption>Illustrasjonsbilde</figcaption></figure>
  </section>
  <div class="wrap scope-inner"><span><strong>${data.cars.length}</strong> bilvarianter</span><span><strong>${brands}</strong> merker</span><a href="/om/">Oppdatert ${dateLabel(data.updated)} ${icon('arrow',15)}</a></div>
  <section class="wrap section"><div class="section-heading"><div><h2>Utforsk nybiler</h2></div><a class="button light" href="/biler/">Se alle biler ${icon('arrow',18)}</a></div>
    <div class="cards" id="featured-cars">${featured.map(car=>carCard(car,data,true)).join('')}</div></section>
  <section class="wrap section"><div class="route-grid">
    <a class="route-tile" href="/kampanjer/"><span class="route-icon">${icon('tag',24)}</span><h3>Kampanjer</h3><p>Sammenlign kontantrabatt, renter og vilkår.</p>${icon('arrow',19)}</a>
    <a class="route-tile" href="/eierkostnad/"><span class="route-icon">${icon('compare',24)}</span><h3>Eierkostnad</h3><p>Regn på finansiering, verditap og utgifter i bruk.</p>${icon('arrow',19)}</a>
    <a class="route-tile" href="/kjopsguide/"><span class="route-icon">${icon('info',24)}</span><h3>Kjøpsguide</h3><p>Se hva du bør sjekke før du velger bil.</p>${icon('arrow',19)}</a>
  </div></section>
  <section class="wrap section"><div class="section-heading"><div><h2>Siste nytt</h2></div><a class="button light" href="/nyheter/">Se alle artikler ${icon('arrow',18)}</a></div><div class="cards">${publishedArticles(data).slice(0,3).map(articleCard).join('')}</div></section>`;
}
export const option = (value,label = value, selected = '') => `<option value="${e(value)}"${String(value) === String(selected) ? ' selected' : ''}>${e(label)}</option>`;
export const select = (name,label,items,zero) => `<label>${e(label)}<select name="${name}">${option('',zero)}${items.map(item=>Array.isArray(item) ? option(item[0],item[1]) : option(item)).join('')}</select></label>`;
const numberFilter = (name,label,placeholder,max,items=[]) => `<label>${label}<input type="number" name="${name}" min="1" max="${max}" placeholder="${placeholder}" inputmode="numeric" ${items.length?'list="values-'+name+'"':''}></label>${items.length?'<datalist id="values-'+name+'">'+items.map(item=>option(item)).join('')+'</datalist>':''}`;
export function catalog(data,{query}={}) {
  const filters = catalogFilters(Object.fromEntries(query || []));
  const results = listResults(data,filters);
  const unique = key => [...new Set(data.cars.map(c=>c[key]))].sort((a,b)=>a.localeCompare(b,'nb'));
  return `<section class="wrap page-head">${breadcrumb([null,'Finn bil'])}<h1>Finn nybil</h1><p>Søk etter en modell, eller filtrer etter det du trenger i bilen.</p></section>
  <div class="wrap catalog-layout">
  <aside class="filters panel"><div class="filter-head"><h2>${icon('sliders',19)} Filtre</h2><button type="reset" class="plain" form="filters">Nullstill</button></div>
    <form id="filters" action="/biler/" method="get">
    <label>Søk<input type="search" name="q" value="${e(filters.q)}" placeholder="Merke, modell eller variant" maxlength="160"></label>
    <button class="button light mobile-filter" type="button" id="mobile-filter" aria-controls="filter-options" aria-expanded="false" hidden>${icon('sliders',19)} <span>Vis filtre</span></button>
    <div class="filter-options" id="filter-options">
    ${numberFilter('price','Makspris (kr)','For eksempel 350 000',25000000,[250000,300000,350000,400000,500000,650000,1000000])}
    ${select('brand','Bilmerke',unique('brand'),'Alle merker')}
    ${select('body','Biltype',unique('body'),'Alle biltyper')}
    ${select('fuel','Drivstoff',unique('fuel'),'Alle drivstoff')}
    ${select('drive','Drivhjul',unique('drive'),'Alle drivhjul')}
    ${select('availability','Salgsstatus',unique('availability'),'Alle salgsstatuser')}
    ${numberFilter('range','Min. elrekkevidde (km)','For eksempel 400',1500,[300,400,450,500,600])}
    <details class="more-filters"><summary>Plass og tilhenger</summary>
    ${select('boot','Min. bagasjerom',[[300,'300 l'],[400,'400 l'],[450,'450 l'],[500,'500 l'],[600,'600 l']],'Alle størrelser')}
    ${select('seats','Min. seter',[4,5,6,7],'Alle seter')}
    ${select('tow','Min. tilhengervekt',[[500,'500 kg'],[750,'750 kg'],[1200,'1 200 kg'],[1500,'1 500 kg'],[2000,'2 000 kg']],'Alle vekter')}</details>
    <label class="check-label"><input type="checkbox" name="offer" value="1"> Kun biler med kampanje</label>
    <label class="check-label"><input type="checkbox" name="rate" value="1"> Kun med kampanjerente</label>
    <label class="check-label"><input type="checkbox" name="verified" value="1"> Kun priser sjekket hos bilmerket</label>
    <label class="check-label"><input type="checkbox" name="saved" value="1"> Kun mine favoritter</label>
    <button class="button dark mobile-filter" type="button" id="apply-filters" hidden>Vis treff</button><noscript><button class="button dark" type="submit">Bruk filtre</button></noscript></div></form>
  </aside>
  <section class="results" aria-label="Søkeresultater"><div class="result-bar"><div><h2 id="results-count" tabindex="-1" aria-live="polite">${resultCount(results)}</h2><p id="results-description">${e(resultDescription(results))}</p></div>
    <div class="result-tools"><label>Vis <select name="show" form="filters">${option('','Automatisk')}${option('models','Én per modell')}${option('variants','Alle varianter')}</select></label><label>Sorter <select name="sort" form="filters">${option('featured','Anbefalt')}${option('price','Laveste pris')}${option('price-desc','Høyeste pris')}${option('range','Lengst rekkevidde')}${option('name','Merke A–Å')}</select></label></div></div>
    <div id="filter-tags" class="filter-tags"></div><div class="cards catalog-cards" id="results-grid">${results.cars.length ? results.cars.slice(0,pageSize).map(car=>carCard(car,data)).join('') : '<div class="empty panel"><h2>Ingen treff</h2><p>Prøv en annen modell eller juster filtrene.</p></div>'}</div>
    <div class="show-more" id="show-more"${results.cars.length>pageSize?'':' hidden'}><button type="button" class="button light">Vis flere biler ${icon('chevron',17)}</button></div></section></div>`;
}
export function resultCount(results) {
  const total = results.cars.length;
  return total+' '+(results.byModel ? total===1?'modell':'modeller' : total===1?'variant':'varianter');
}
export function resultDescription(results) {
  return results.byModel ? results.variantCount+' varianter i søket. Én vises per modell.'
    : 'Hver oppføring viser pris og data for en konkret variant.';
}

export function specValue(car, spec) {
  const value = car[spec.key];
  const chargeable = car.fuel === 'Elbil' || car.fuel === 'Ladbar hybrid';
  const inapplicable = (!chargeable && ['range','charging','chargeMinutes','acCharging','energyUse'].includes(spec.key)) || (car.fuel === 'Elbil' && spec.key === 'fuelUse');
  return value == null ? (inapplicable ? 'Ikke relevant' : 'Ikke oppgitt') : spec.unit == null ? value : measure(value,spec.unit);
}
function specGroups(car) {
  return [...new Set(specs.map(spec=>spec.group))].map(group=>`<div class="spec-group"><h3>${e(group)}</h3><dl class="spec-list">${specs.filter(spec=>spec.group===group).map(spec=>'<div><dt>'+e(spec.label)+'</dt><dd>'+e(specValue(car,spec))+'</dd></div>').join('')}</dl></div>`).join('');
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
  const total = priceWithAdditions(price.value,selection);
  const loan = campaignPreview(offer,price.value,selection);
  const deliveryReference = car.deliveryContext && price.label!=='Kampanjepris' ? car.deliveryContext : '';
  const rows = [
    [price.label,nok(price.value)],
    ...(selection.equipment.length ? [['Valgte tilvalg',nok(selection.extras)]] : []),
    ...(selection.additional != null ? [['Andre tillegg',nok(selection.additional)]] : []),
    ...(selection.delivery != null ? [['Ekstra levering',nok(selection.delivery)]] : [])
  ];
  return `<dl class="purchase-costs">${rows.map(([label,value])=>`<div><dt>${e(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
    <div class="purchase-total"><span>${selection.added ? 'Anslått pris med tillegg' : 'Bilpris'}</span><strong>${total==null?'Pris avventes':nok(total)}</strong></div>
    <p class="source-meta">${e(priceStatus(price))} · ${external(price.source,'Priskilde')} · ${dateLabel(price.checked)}</p>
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
  const alternatives = data.cars.filter(c=>c.model===car.model && c.brand===car.brand && c.id!==car.id);
  const quickFacts = [[car.range,'km','Rekkevidde (WLTP)'],[car.boot,'l','Bagasjerom'],[car.tow,'kg','Tilhengervekt med brems'],[car.seats,'','Seter']];
  return `<div class="wrap vehicle-page">${breadcrumb(['/biler/','Finn bil'],[null,carTitle(car)])}
   <div class="vehicle-layout"><section class="vehicle-intro detail-info">
    <p class="eyebrow">${e(car.fuel)} · ${e(car.availability)}</p><h1>${e(carTitle(car))}</h1><p class="detail-trim">${e(car.trim)}</p>
    ${car.summary?'<p class="vehicle-description">'+e(car.summary)+'</p>':''}
    ${car.image?'<figure class="detail-media">'+carImage(car,'cover',true)+(car.imageSource?'<figcaption>'+external(car.imageSource,'Bildekilde')+'</figcaption>':'')+'</figure>':''}
    <dl class="vehicle-facts">${quickFacts.filter(([value])=>value!=null).map(([value,unit,label])=>`<div><dt>${label}</dt><dd>${unit?measure(value,unit):value}</dd></div>`).join('')}</dl>
    <div class="detail-actions"><a class="button light" href="#utstyr">Se utstyr</a><button class="button light" type="button" data-compare="${car.id}" aria-pressed="false">${icon('compare',17)} Sammenlign</button><button class="icon-button light" type="button" data-fav="${car.id}" aria-label="Lagre som favoritt" aria-pressed="false">${icon('heart')}</button></div>
    <nav class="vehicle-links" aria-label="På denne bilsiden"><a href="#kampanjevilkar">Kampanjevilkår</a><a href="#spesifikasjoner">Spesifikasjoner</a>${alternatives.length?'<a href="#andre-utgaver">Andre utgaver</a>':''}</nav>
   </section>
   <aside class="panel purchase-box" id="din-pris" aria-labelledby="purchase-title"><h2 id="purchase-title">Pris og finansiering</h2>
    <div id="purchase-summary" aria-live="polite">${purchaseSummary(car,price,rate,purchaseSelection(car,new URLSearchParams()))}</div>
    <form id="car-purchase"><details><summary>Legg inn egne tillegg</summary><div class="loan-fields">
     <label>Andre tillegg (kr)<input type="number" inputmode="numeric" min="0" max="${maxPurchaseAddition}" name="tillegg" placeholder="F.eks. vinterhjul" disabled></label>
     <label>Ekstra levering (kr)<input type="number" inputmode="numeric" min="0" max="${maxPurchaseAddition}" name="levering" placeholder="Beløp fra forhandler" disabled></label>
     </div><p class="note" id="purchase-input-hint" hidden>Skriv et helt beløp mellom 0 og ${nok(maxPurchaseAddition)}.</p></details></form>
   </aside>
   <div class="vehicle-sections">${equipmentSection(car)}
    <section id="kampanjevilkar" class="vehicle-section"><div class="section-heading"><div><h2>Kampanjevilkår</h2><p>${offers.length?'Sjekk hvilke tilbud som kan kombineres.':'Ingen aktive kampanjer er registrert for denne varianten.'}</p></div></div>
    ${offers.length ? '<div class="offer-list">'+offers.map(offer=>offerCard(offer,car)).join('')+'</div>' : ''}</section>
    <section id="spesifikasjoner" class="vehicle-section"><div class="section-heading"><div><h2>Spesifikasjoner</h2><p>Tall for ${e(car.trim)}. ${external(car.specSource || car.source,'Teknisk kilde')}${car.serviceSource?' · '+external(car.serviceSource,'Servicekilde'):''}</p></div></div><div class="spec-groups">${specGroups(car)}</div></section>
    <div class="vehicle-more"><a class="text-link" href="/eierkostnad/?biler=${car.id}">Beregn eierkostnad ${icon('arrow',16)}</a>${external(car.maker,'Se hos bilmerket')}${car.note?'<p class="note">'+e(car.note)+'</p>':''}</div>
   </div></div>
   ${alternatives.length?'<section id="andre-utgaver" class="section"><div class="section-heading"><h2>Andre utgaver</h2><a class="button light" href="/sammenlign/?biler='+[car,...alternatives.slice(0,2)].map(item=>item.id).join(',')+'">Sammenlign utgaver</a></div><div class="cards">'+alternatives.map(c=>carCard(c,data)).join('')+'</div></section>':''}</div>`;
}
export function offerCard(offer,car) {
  const rate = offer.kind === 'Rente';
  const isPrice = offer.kind === 'Pris';
  return `<article class="offer-card panel"><div class="offer-main">
  <span class="badge tone">${e(offer.kind === 'Utstyr' ? 'Kjøpsvilkår' : offer.kind === 'Rente' ? 'Billån' : 'Kontanttilbud')}</span>
  <h3><a href="${carHref(car.id)}">${e(offer.title)}</a></h3><p class="offer-variant">${e(carTitle(car))} · ${e(car.trim)}</p>
  ${rate ? '<dl class="offer-facts"><div><dt>Nominell kampanjerente</dt><dd>'+pct(offer.rate)+'</dd></div><div><dt>Effektiv rente i eksemplet</dt><dd>'+pct(offer.effective)+'</dd></div><div><dt>Etter '+offer.months+' måneder</dt><dd>'+pct(offer.afterRate)+'</dd></div></dl>' : isPrice ? '<p class="offer-price">'+e(nok(offer.price))+'</p>' : ''}
  ${rate && offer.financePrice != null ? '<p class="offer-buy-price">Bilpris med dette lånet: <strong>'+e(nok(offer.financePrice))+'</strong></p>' : ''}
  <p>${e(offer.terms)}</p><p class="source-meta">${icon('calendar',16)} Gjelder til ${dateLabel(offer.end)} · ${offer.verified ? 'Sjekket hos bilmerket' : 'Bekreft vilkårene hos bilmerket'} ${offer.verified ? dateLabel(offer.checked) : ''}</p>
  <div class="offer-actions">${external(offer.source,'Se kampanjevilkår')}${rate ? '<a class="button light small" href="/finansiering/?bil='+car.id+'&amp;tilbud='+offer.id+'">Regn på lånet</a>' : ''}</div></div></article>`;
}

export function campaignList(offers,cars) {
  const groups=new Map();
  for (const offer of offers) {
    const car=cars.get(offer.car);
    const key=JSON.stringify([carTitle(car),offer.title,offer.kind,offer.source,offer.start,offer.end]);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push({car,offer});
  }
  return [...groups.values()].map(group=>{
    if (group.length===1) return offerCard(group[0].offer,group[0].car);
    const {offer}=group[0];
    const prices=group.map(({offer})=>offer.price);
    const rates=new Set(group.map(({offer})=>offer.rate));
    const subtitle=offer.kind==='Pris' ? 'Fra '+nok(Math.min(...prices)) : offer.kind==='Rente' && rates.size===1
      ? pct(offer.rate)+' nominell rente' : 'Gjelder til '+dateLabel(offer.end);
    return '<details class="panel campaign-group"><summary><span><strong>'+e(offer.title)+'</strong><span>'+e(subtitle)+'</span></span>'+
      '<span class="badge tone">'+group.length+' varianter</span>'+icon('chevron',17)+'</summary><div class="offer-list">'+
      group.map(({car,offer})=>offerCard(offer,car)).join('')+'</div></details>';
  }).join('');
}

export function campaigns(data) {
  return `<section class="wrap page-head">${breadcrumb([null,'Kampanjer'])}<h1>Nybilkampanjer</h1><p>Se kontantrabatter, kjøpsvilkår og hva kampanjelånet koster etter at introduksjonsrenten er over.</p></section>
   <section class="wrap section snug"><div class="tabs" id="offer-tabs" aria-label="Filtrer tilbud"><button type="button" data-offer-kind="" aria-pressed="true">Alle tilbud</button><button type="button" data-offer-kind="Rente" aria-pressed="false">Billån</button><button type="button" data-offer-kind="Pris" aria-pressed="false">Kontanttilbud</button><button type="button" data-offer-kind="Utstyr" aria-pressed="false">Kjøpsvilkår</button></div>
   <p class="status-label" id="offer-count" aria-live="polite"></p><div class="offer-list" id="offer-list">${campaignList(data.offers.filter(o=>carOffers(data,o.car).includes(o)),new Map(data.cars.map(car=>[car.id,car])))}</div></section>`;
}
export const publishedArticles = data => data.articles.filter(a=>a.published).sort((a,b)=>b.date.localeCompare(a.date));
export function articleCard(a) {
  return `<article class="article-card panel"><a class="article-media ${a.image ? '' : 'article-no-image'}" href="${articleHref(a.id)}" aria-hidden="true" tabindex="-1">${a.image ? '<img src="'+e(asset(a.image))+'" alt="" width="800" height="450" loading="lazy">' : icon('calendar',50)}</a><div class="article-content"><p class="article-date">${e(a.category)} · ${dateLabel(a.date)}</p><h3><a href="${articleHref(a.id)}">${e(a.title)}</a></h3><p>${e(a.summary)}</p><a class="text-link" href="${articleHref(a.id)}">Les artikkelen ${icon('arrow',16)}</a></div></article>`;
}
export function news(data) {
  return `<section class="wrap page-head">${breadcrumb([null,'Nyheter'])}<h1>Nyheter og kjøpsråd</h1><p>Følg med på nye biler, kampanjer og endringer i nybilmarkedet.</p></section>
  <section class="wrap section snug"><div class="tabs" id="news-tabs" aria-label="Nyhetskategorier">${['Alle','Nye biler','Kampanjer','Kjøpsråd','Marked'].map((label,i)=>'<button data-news-kind="'+(i?label:'')+'" type="button" aria-pressed="'+!i+'">'+label+'</button>').join('')}</div><div class="cards" id="news-list">${publishedArticles(data).map(articleCard).join('')}</div></section>`;
}
export function articleDetail(a,data) {
  return `<section class="wrap page-head">${breadcrumb(['/nyheter/','Nyheter'],[null,a.title])}</section>
  <article class="wrap article-detail"><p class="eyebrow">${e(a.category.toUpperCase())} · ${dateLabel(a.date)}</p><h1>${e(a.title)}</h1><p class="lead">${e(a.summary)}</p>
  ${a.image ? '<figure><img src="'+e(asset(a.image))+'" width="1160" height="500" alt="">'+(a.imageSource ? '<figcaption>'+external(a.imageSource,'Bildekilde')+'</figcaption>' : '')+'</figure>' : ''}
  <div class="prose">${a.body.map(p=>'<p>'+e(p)+'</p>').join('')}${a.sources.length ? '<h2>Kilder</h2><ul>'+a.sources.map(s=>'<li>'+external(s.url,s.label)+'</li>').join('')+'</ul>' : ''}</div></article>
  ${a.related.length ? '<section class="wrap section"><div class="section-heading"><h2>Biler i artikkelen</h2></div><div class="cards">'+a.related.map(id=>carCard(data.cars.find(c=>c.id===id),data)).join('')+'</div></section>' : ''}`;
}
export function comparePage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Sammenlign'])}<h1>Sammenlign biler</h1><p>Velg opptil tre varianter og se pris, rekkevidde og utstyrsfakta side om side.</p></section>
  <section class="wrap section snug"><div class="compare-controls panel"><label>Legg til bilvariant<input type="search" id="compare-search" placeholder="Søk etter merke, modell eller variant" autocomplete="off"></label><label class="check-label compare-differences"><input type="checkbox" id="compare-differences"> Vis bare forskjeller</label><button class="button light" type="button" id="compare-share">Kopier lenke</button><a class="button light" id="compare-cost-link" href="/eierkostnad/">Sammenlign eierkostnad</a><a class="text-link" href="/biler/">Finn biler i oversikten ${icon('arrow',17)}</a></div><div id="compare-options" class="compare-options"></div><p id="compare-status" aria-live="polite"></p><div id="compare-table"></div></section>`;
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
 <div><div id="loan-results" class="loan-results" tabindex="-1" aria-live="polite"></div><p class="note">Vi regner på annuitetslån med uendret rente i hver periode. Bankens effektive rente gjelder vilkårene i bankens eget låneeksempel.</p></div></section>`;
}
export function about(data) {
 const variants=data.cars.length;
 const models=new Set(data.cars.map(car=>`${car.brand} ${car.model}`)).size;
 return `<section class="wrap page-head">${breadcrumb([null,'Om guiden'])}<h1>Om Bilkjøpsguide</h1><p>En nybilguide som gjør det enklere å sammenligne tilbud i Norge.</p></section>
 <section class="wrap section snug"><div class="prose panel about"><h2>Hva dekker guiden?</h2><p>Katalogen inneholder ${models} modeller og ${variants} varianter i Norge. Utvalget oppdateres og utvides fortløpende. «Lagerbil» betyr at bilmerket eller en merkeforhandler tilbyr varianten så lenge lageret rekker. Forhandleren kan bekrefte om en konkret bil fortsatt er tilgjengelig.</p><h2>Slik leser du oversikten</h2><p>Hver side gjelder én bilvariant. Pris, rekkevidde og utstyr kan endre seg med motor, batteri, utstyrsnivå og modellår. Modellbilder kan vise en annen utstyrsvariant.</p><p>«Sjekket hos bilmerket» betyr at prisen er sjekket mot produsentens, importørens eller en merkeforhandlers opplysninger på den oppgitte datoen. «Pris må bekreftes» brukes ved referansepriser og beregnede priser. «Ikke oppgitt» på bilsiden betyr at vi mangler et tall for varianten.</p>
 <h2>Pris og kampanje</h2><p>En aktiv kontantrabatt vises som kampanjepris. Lånerente, kontantrabatt og andre kjøpsvilkår kan ha ulike krav. Ved en utløpt kampanje viser vi en kjent alternativ pris når en slik pris er registrert.</p><p>Månedsbeløpet i kalkulatoren er et estimat. Be forhandleren bekrefte samlet pris med frakt, vinterhjul, eventuelle gebyrer og leveringsdato.</p>
 <h2>Data til apper</h2><p>Bilvariantene, kampanjene og de publiserte artiklene er tilgjengelige i et strukturert, versjonert format.</p><ul><li><a href="/api/v1/catalog.json">Åpne katalogdata (JSON)</a></li><li><a href="/api/v1/schema.json">Åpne feltskjema (JSON)</a></li></ul></div></section>`;
}

export function privacy() {
  return `<section class="wrap page-head">${breadcrumb([null,'Personvern'])}<h1>Personvern</h1><p>Favoritter, bilvalg og egne tall blir lagret i nettleseren på enheten du bruker.</p></section>
  <section class="wrap section snug"><div class="prose panel about">
    <h2>Dette lagres på enheten</h2><p>Appen husker favoritter, sammenligninger, krav i bilvelgeren og verdier du skriver inn i kalkulatoren. Nettleseren kan også lagre offentlige sider og katalogen slik at de kan brukes når nettet er borte. Du kan fjerne disse opplysningene ved å slette nettsteddata for Bilkjøpsguide i nettleserens innstillinger.</p>
    <h2>Dette sendes når du bruker guiden</h2><p>Når du åpner en side, mottar serveren forespørselen med adressen, eventuelle søkefiltre i lenken og vanlige nettverksopplysninger. Selve utregningen skjer på enheten. En delt sammenligningslenke inneholder valgte bilvarianter. Offentlige sider kan brukes uten konto.</p>
    <h2>Lenker til bilmerkene</h2><p>Når du åpner en ekstern lenke, gjelder personvernvilkårene hos mottakeren. Redaktører bruker en egen innlogging gjennom Cloudflare Access.</p>
  </div></section>`;
}

const buyerPaths = [
  { title:'Med et fast budsjett', body:'Sett makspris og sjekk leveringskostnader og vinterhjul før du sammenligner tilbudene.', symbol:'tag', href:'/biler/?price=350000&sort=price', button:'Finn biler under 350 000 kr' },
  { title:'Til lange turer', body:'Se rekkevidde for den konkrete varianten. Ladetid fra 10 til 80 prosent er ofte mer nyttig enn maksimal ladeeffekt alene.', symbol:'range', href:'/biler/?range=450&sort=range', button:'Finn biler med minst 450 km' },
  { title:'Med familie og bagasje', body:'Sjekk antall seter og bagasjerom i normal stilling. Prøvekjør med barnesetene eller utstyret du faktisk bruker.', symbol:'car', href:'/biler/?seats=5&boot=450', button:'Finn biler med plass' },
  { title:'Med tilhenger', body:'Bruk tillatt tilhengervekt med brems for den aktuelle varianten. Be forhandleren bekrefte at bilen kan leveres med hengerfeste.', symbol:'drive', href:'/biler/?tow=1200', button:'Finn biler som trekker minst 1 200 kg' }
];

export function guide() {
  return `<section class="wrap page-head">${breadcrumb([null,'Kjøpsguide'])}<h1>Hva trenger du av bilen?</h1><p>Start med kravene du har i hverdagen. Da blir det lettere å se hvilke modeller som er verdt å prøvekjøre.</p></section>
    <section class="wrap section snug guide-paths" aria-label="Finn biler ut fra behov">
      ${buyerPaths.map(path=>'<article class="panel need-card"><span class="route-icon">'+icon(path.symbol,24)+'</span><h2>'+e(path.title)+'</h2><p>'+e(path.body)+'</p><a class="text-link" href="'+e(path.href)+'">'+e(path.button)+' '+icon('arrow',17)+'</a></article>').join('')}
    </section>
    <section class="wrap section"><div class="section-heading"><div><h2>Før du signerer</h2><p>Be selgeren bekrefte disse punktene i et skriftlig tilbud.</p></div></div>
    <ol class="panel purchase-list">
      <li><strong>Riktig bilvariant.</strong> Sjekk batteri, drivlinje, utstyrsnivå og modellår.</li>
      <li><strong>Pris levert.</strong> Be om totalsummen med frakt, avgifter og nødvendig utstyr.</li>
      <li><strong>Finansiering.</strong> Se kontantpris, pris med kampanjelån, gebyrer og rente etter kampanjeperioden.</li>
      <li><strong>Leveringsdato og vilkår.</strong> Avklar hva som skjer med prisen hvis levering eller registrering blir forsinket.</li>
      <li><strong>Garanti og service.</strong> Spør etter serviceintervall og pris for planlagt vedlikehold de første årene.</li>
    </ol></section>`;
}
