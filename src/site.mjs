import { about, articleDetail, breadcrumb, campaigns, carDetail, catalog, catalogPageTitle, comparePage, contact, esc, finance, frame, guide, home, news, privacy, publishedArticles, savedPage, winterPage } from '../public/view.js';
import { articleHref, carHref, carTitle, catalogFilters } from '../public/core.js';
import { specs } from '../public/specs.js';
import { buyerPage, ownershipPage } from '../public/purchase-view.js';
import { equipmentStatuses } from './catalog.mjs';
import { articleEntity, siteUrl, socialImage, socialImageAlt, structuredData, vehicleDescription, vehicleEntity } from './seo.mjs';

const guideShellPages = new Set(['/kjopsguide/','/om/','/personvern/','/kontakt/','/sidekart/','/finansiering/','/404/']);

export function html(page,body) {
  const title = page.title+' | Bilkjøpsguiden';
  const image = siteUrl(page.image || socialImage);
  const imageAlt = page.image ? page.imageAlt || page.title : socialImageAlt;
  const canonical = page.canonical===false ? '' : siteUrl(page.path);
  const jsonLd = canonical ? JSON.stringify(structuredData(page)).replaceAll('<','\\u003c') : '';
  let entryScript = '/app.js';
  if (page.path==='/') entryScript = '/home-page.js';
  else if (page.path.startsWith('/nyheter/')) entryScript = '/news-page.js';
  else if (/^\/biler\/[a-z0-9-]+\/$/.test(page.path)) entryScript = '/vehicle-page.js';
  else if (guideShellPages.has(page.path)) entryScript = '/guide-page.js';
  return `<!doctype html>
<html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(page.description)}">
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${page.noindex ? '<meta name="robots" content="noindex, follow">' : ''}
<meta name="theme-color" content="#ffffff"><meta property="og:site_name" content="Bilkjøpsguiden"><meta property="og:locale" content="nb_NO">
<meta property="og:type" content="${page.type || 'website'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(page.description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ''}<meta property="og:image" content="${esc(image)}"><meta property="og:image:alt" content="${esc(imageAlt)}">
${page.image ? '' : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${esc(image)}"><meta name="twitter:image:alt" content="${esc(imageAlt)}">
${page.published ? `<meta property="article:published_time" content="${esc(page.published)}">` : ''}${jsonLd ? `<script type="application/ld+json">${jsonLd}</script>` : ''}
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48"><link rel="icon" href="/logo.svg" type="image/svg+xml" sizes="any">
<link rel="preload" href="/palette.css" as="style"><link rel="stylesheet" href="/style.css">
<script type="module" src="${entryScript}"></script></head><body>${frame({...page,showSitemap:true},body)}</body></html>`;
}

const optional = t => ({type:[t,'null']});
export const schema = {
  $schema:'https://json-schema.org/draft/2020-12/schema',
  title:'Bilkjøpsguiden – katalog v1',
  type:'object',
  required:['version','updated','cars','offers','articles'],
  properties:{
    version:{const:1},updated:{type:'string',format:'date'},publishedAt:{type:'string',format:'date-time'},
    cars:{type:'array',items:{$ref:'#/$defs/car'}},
    offers:{type:'array',items:{$ref:'#/$defs/offer'}},
    articles:{type:'array',items:{$ref:'#/$defs/article'}}
  },
  $defs:{
    car:{type:'object',properties:{
      id:{type:'string'},brand:{type:'string'},model:{type:'string'},trim:{type:'string'},
      price:{...optional('number'),description:'Registrert referansepris i NOK eller null når norsk pris avventes. Aktuelle kampanjepriser er i offers.'},
      priceType:{type:'string'},priceUntil:{...optional('string'),format:'date'},
      checked:{type:'string',format:'date'},verified:{type:'boolean'},availability:{type:'string'},
      source:{type:'string',format:'uri'},specSource:{...optional('string'),format:'uri'},serviceSource:{...optional('string'),format:'uri'},maker:{type:'string',format:'uri'},
      dimensionsSource:{...optional('string'),format:'uri'},chargeTimeSource:{...optional('string'),format:'uri'},
      image:optional('string'),imageSource:optional('string'),note:optional('string'),
      gallery:{...optional('object'),required:['pictured','photos'],properties:{
        pictured:{type:'string'},note:{type:'string'},photos:{type:'array',minItems:1,maxItems:12,items:{
          type:'object',required:['image','subject','credit','source','license','licenseUrl'],properties:{
            image:{type:'string'},subject:{type:'string'},credit:{type:'string'},
            source:{type:'string',format:'uri'},license:{type:'string'},licenseUrl:{type:'string',format:'uri'},changes:{type:'string'}
          }
        }}
      }},
      summary:optional('string'),deliveryContext:optional('string'),serviceNote:optional('string'),
      equipmentSource:{...optional('string'),format:'uri'},equipmentChecked:{...optional('string'),format:'date'},
      equipment:{...optional('array'),items:{type:'object',required:['id','label','status'],properties:{
        id:{type:'string'},label:{type:'string'},status:{enum:equipmentStatuses},price:optional('integer'),detail:optional('string')
      }}},
      featured:optional('number'),
      ...Object.fromEntries(specs.map(s=>[s.key,{...optional(s.type),title:s.label,description:s.unit ? 'Enhet: '+s.unit : s.label}]))
    }},
    offer:{type:'object',properties:{
      id:{type:'string'},car:{type:'string',description:'Refererer til cars[].id.'},kind:{enum:['Pris','Rente','Utstyr']},title:{type:'string'},terms:{type:'string'},
      source:{type:'string',format:'uri'},checked:{type:'string',format:'date'},start:{type:'string',format:'date'},end:{type:'string',format:'date',description:'Siste gyldige dato, inklusiv, i Europe/Oslo.'},
      verified:{...optional('boolean'),description:'Kampanjevilkårene er bekreftet hos bilmerket eller den norske importøren.'},
      archived:{...optional('boolean'),description:'Arkiverte vilkår er tilgjengelige for redaktøren.'},
      price:optional('number'),financePrice:optional('number'),rate:optional('number'),effective:optional('number'),afterRate:optional('number'),
      months:optional('integer'),loanYears:optional('number'),minDeposit:optional('number'),setup:optional('number'),monthlyFee:optional('number'),setupFinanced:{...optional('boolean'),description:'Etableringsgebyret inngår i lånebeløpet når verdien er true.'}
    }},
    article:{type:'object',properties:{
      id:{type:'string'},title:{type:'string'},category:{type:'string'},summary:{type:'string'},image:optional('string'),imageSource:optional('string'),
      body:{type:'array',items:{type:'string'}},sources:{type:'array',items:{type:'object',required:['label','url'],properties:{label:{type:'string'},url:{type:'string',format:'uri'}}}},
      related:{type:'array',items:{type:'string'}},date:{type:'string',format:'date'},published:{const:true}
    }}
  }
};

for (const definition of Object.values(schema.$defs)) {
  definition.required = Object.keys(definition.properties);
  definition.additionalProperties = false;
}

function record(items,definition) {
  return items.map(item=>Object.fromEntries(Object.keys(schema.$defs[definition].properties).map(key=>[key,item[key]??null])));
}

export function publicCatalog(data) {
  return {version:1,updated:data.updated,publishedAt:data.publishedAt ?? data.updated+'T00:00:00.000Z',
    cars:record(data.cars,'car'),offers:record(data.offers.filter(offer=>!offer.archived),'offer'),articles:record(publishedArticles(data),'article')};
}


const primaryPages = {
  '/': ['Finn din neste nybil', 'Sammenlign norske nybilpriser, rekkevidde, vintertester, kampanjer og eierkostnad. Finn elbiler, hybrider og andre nybiler som passer behovene dine.', home],
  '/biler/': [catalogPageTitle, 'Finn nybiler i Norge. Filtrer på pris, bilmerke, rekkevidde, firehjulstrekk, bagasjerom og tilhengervekt, og se hvilke modeller som kommer.', catalog],
  '/bilvelger/': ['Bilvelger – finn en bil som passer', 'Få forslag til nybil ut fra budsjett, kjørelengde, plassbehov og utstyr. Gå videre til bilmodeller som passer valgene dine.', buyerPage],
  '/vintertest/': ['Vintertest av elbiler', 'Se målt vinterrekkevidde og ladetid fra uavhengige elbiltester. Sammenlign målingene med oppgitt rekkevidde og ladetid.', winterPage],
  '/eierkostnad/': ['Beregn og sammenlign eierkostnad for bil', 'Beregn hva det koster å eie en nybil. Sammenlign verditap, finansiering, service, energi og andre løpende bilutgifter.', ownershipPage],
  '/kampanjer/': ['Nybilkampanjer i Norge', 'Sammenlign kontanttilbud, kampanjerente og utstyrstilbud på nybil. Sjekk dato, lånevilkår og kilden bak hver kampanje.', campaigns],
  '/nyheter/': ['Bilnyheter og kjøpsråd', 'Les om nye bilmodeller, endringer i det norske nybilmarkedet og hva du bør sjekke før du kjøper bil.', news],
  '/sammenlign/': ['Sammenlign bilmodeller og utstyr', 'Sammenlign opptil tre bilvarianter side om side. Se forskjeller i pris, rekkevidde, utstyr, plass og tilhengervekt.', comparePage],
  '/finansiering/': ['Billånskalkulator – beregn billån', 'Beregn månedsbeløp og totalkostnad for billån. Sammenlign vanlig rente og kampanjerente med egenkapital, lånetid og gebyrer.', finance],
  '/kjopsguide/': ['Kjøpsguide for nybil', 'Få hjelp til å velge og kjøpe nybil. Finn ut hva du bør undersøke om plass, vinterkjøring, tilhenger, lading og bilbudsjett.', guide],
  '/om/': ['Om guiden og kildene', 'Se hvordan Bilkjøpsguiden samler og kontrollerer norske nybilpriser, kampanjer og spesifikasjoner, og hvordan du kan melde fra om feil.', about],
  '/personvern/': ['Personvern i Bilkjøpsguiden', 'Les hvordan Bilkjøpsguiden behandler opplysninger og lagrer favoritter, søk og kjøpsnotater på nettet og i appen.', privacy],
  '/kontakt/': ['Hjelp og kontakt', 'Kontakt Enkelflyt AS for hjelp med Bilkjøpsguiden, spørsmål om appen eller rettelser av bilinformasjon og priser.', contact],
  '/sidekart/': ['Sidekart', 'Finn alle oversikter, kjøpsverktøy, artikler og bilvarianter i Bilkjøpsguiden fra én side.', htmlSitemap]
};

function htmlSitemap(data) {
  const list = (entries,className) => `<ul class="${className}">${entries.map(([path,title])=>
    `<li><a href="${esc(path)}">${esc(title)}</a></li>`).join('')}</ul>`;
  const brands = Map.groupBy(data.cars,car=>car.brand);
  const byName = (a,b) => a.localeCompare(b,'nb');
  // Encode the exact brand so a new or similarly named brand cannot change an existing link.
  const brandPaths = [...brands.keys()].sort(byName).map(brand=>[
    '#merke-'+encodeURIComponent(brand).replaceAll('_','%5F').replaceAll('%','_'),brand
  ]);
  const sections = brandPaths.map(([anchor,brand])=>{
    const links = brands.get(brand).map(car=>[carHref(car.id),carTitle(car)+' '+car.trim]);
    return `<section class="sitemap-brand"><div class="sitemap-brand-heading">
      <h3 id="${esc(anchor.slice(1))}" tabindex="-1">${esc(brand)}</h3>
      <a href="#sidekart-merker">Til bilmerkene</a></div>
      ${list(links.sort((a,b)=>byName(a[1],b[1])),'sitemap-links')}
    </section>`;
  });
  const pages = Object.entries(primaryPages).filter(([path])=>path!=='/sidekart/').map(([path,[title]])=>[path,title]);
  const articles = publishedArticles(data).map(article=>[articleHref(article.id),article.title]);
  return `<section class="wrap page-head">${breadcrumb([null,'Sidekart'])}<h1>Sidekart</h1>
  <p><a class="text-link" href="#sidekart-merker">Hopp til bilmerkene</a></p></section>
  <div class="wrap section snug sitemap">
    <div class="sitemap-overview">
      <section class="panel sitemap-group"><h2>Nettsider og kjøpsverktøy</h2>${list(pages,'sitemap-links')}</section>
      <section class="panel sitemap-group"><h2>Nyheter og kjøpsråd</h2>${list(articles,'sitemap-links')}</section>
    </div>
    <section aria-labelledby="sitemap-vehicles"><h2 id="sitemap-vehicles">Bilvarianter etter merke</h2>
      <nav id="sidekart-merker" tabindex="-1" aria-label="Hopp til bilmerke">${list(brandPaths,'sitemap-markers')}</nav>
      ${sections.join('')}
    </section>
  </div>`;
}

export function renderPage(path, data, options = {}) {
  const root = ['/','Forside'];
  const query = options.query;
  if (path==='/lagret/') {
    return html({path,title:'Lagret',description:'Åpne bilene, søkene og eierkostnadskladden du har lagret på denne enheten.',parents:[root],noindex:true},savedPage());
  }
  if (Object.hasOwn(primaryPages,path)) {
    const [title,description,render] = primaryPages[path];
    const catalogQuery = path==='/biler/' && query ? Object.fromEntries(query) : {};
    const filters = catalogFilters(catalogQuery);
    const personal = query && [...query.keys()].some(key=>!/^(?:utm_.+|gclid|msclkid|fbclid)$/i.test(key));
    const noindex = Object.keys(filters).length>0 || Object.hasOwn(catalogQuery,'page') ||
      ['/sammenlign/','/eierkostnad/','/finansiering/'].includes(path) && personal;
    const pageTitle = filters.saved==='1' ? 'Lagrede biler' : title;
    return html({path,title:pageTitle,description,parents:[root],noindex},render(data,options));
  }
  const vehicle = path.match(/^\/biler\/([a-z0-9-]+)\/$/);
  if (vehicle) {
    const car = data.cars.find(item=>item.id===vehicle[1]);
    if (!car) return null;
    const title = carTitle(car)+' '+car.trim;
    return html({path,title,description:vehicleDescription(car),image:car.image,
      imageAlt:car.image && (car.image.startsWith('/media/modell-') ? 'Illustrasjon av '+carTitle(car) : carTitle(car)),
      parents:[root,['/biler/','Finn bil']],entity:vehicleEntity(car,title)},carDetail(car,data));
  }
  const post = path.match(/^\/nyheter\/([a-z0-9-]+)\/$/);
  if (post) {
    const article = data.articles.find(item=>item.published && item.id===post[1]);
    if (!article) return null;
    return html({path,title:article.title,description:article.summary,type:'article',published:article.date,
      image:article.image,imageAlt:article.image && article.title,parents:[root,['/nyheter/','Nyheter']],
      entity:articleEntity(article,path)},articleDetail(article,data));
  }
  return null;
}

export const getPrimaryPagePaths = () => Object.keys(primaryPages);

export function getPagePaths(data) {
  return [...getPrimaryPagePaths(),...data.cars.map(car=>carHref(car.id)),...publishedArticles(data).map(article=>articleHref(article.id))];
}

export function sitemapXml(data) {
  const links = getPagePaths(data).map(path=>`  <url><loc>${esc(siteUrl(path))}</loc></url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links.join('\n')}\n</urlset>\n`;
}

export const errorPage = () => html({path:'/404/',title:'Fant ikke siden',description:'Adressen kan ha blitt endret.',canonical:false,noindex:true},
  '<section class="wrap page-head"><h1>Fant ikke siden</h1><p>Adressen kan ha blitt endret.</p><p><a class="button dark" href="/biler/">Gå til biloversikten</a></p></section>');
