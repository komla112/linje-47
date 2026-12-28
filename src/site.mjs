import { about, articleDetail, campaigns, carDetail, catalog, comparePage, contact, esc, finance, frame, guide, home, news, privacy, publishedArticles, winterPage } from '../public/view.js';
import { articleHref, carHref, carTitle } from '../public/core.js';
import { specs } from '../public/specs.js';
import { buyerPage, installPage, ownershipPage } from '../public/purchase-view.js';
import { equipmentStatuses } from './catalog.mjs';

export function html(page,body) {
  const title = page.title ? page.title + ' | Bilkjøpsguide' : 'Bilkjøpsguide – finn din neste nybil';
  const description = page.description || 'Sammenlign pris, rekkevidde og nybilkampanjer i Norge.';
  return `<!doctype html>
<html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#ffffff"><meta property="og:type" content="${page.type || 'website'}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<link rel="icon" href="/logo.svg" type="image/svg+xml"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/app-192.png"><link rel="stylesheet" href="/style.css">
<script type="module" src="/app.js"></script><script defer src="/pwa.js"></script></head><body>${frame(page,body)}</body></html>`;
}

const optional = t => ({type:[t,'null']});
export const schema = {
  $schema:'https://json-schema.org/draft/2020-12/schema',
  title:'Bilkjøpsguide – katalog v1',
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
      summary:optional('string'),deliveryContext:optional('string'),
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
  '/': [null, home],
  '/biler/': ['Finn nybil', catalog],
  '/bilvelger/': ['Bilvelger', buyerPage],
  '/vintertest/': ['Vintertest av elbiler', winterPage],
  '/eierkostnad/': ['Eierkostnad', ownershipPage],
  '/app/': ['Installer Bilkjøpsguide', installPage],
  '/kampanjer/': ['Nybilkampanjer', campaigns],
  '/nyheter/': ['Nyheter og kjøpsråd', news],
  '/sammenlign/': ['Sammenlign biler', comparePage],
  '/finansiering/': ['Billånskalkulator', finance],
  '/kjopsguide/': ['Kjøpsguide', guide],
  '/om/': ['Om guiden og kildene', about],
  '/personvern/': ['Personvern', privacy],
  '/kontakt/': ['Hjelp og kontakt', contact]
};

export function renderPage(path, data, options = {}) {
  if (Object.hasOwn(primaryPages,path)) {
    const [title,render] = primaryPages[path];
    return html({path,title},render(data,options));
  }
  const vehicle = path.match(/^\/biler\/([a-z0-9-]+)\/$/);
  if (vehicle) {
    const car = data.cars.find(item=>item.id===vehicle[1]);
    if (!car) return null;
    const title = carTitle(car)+' '+car.trim;
    return html({path,title,description:car.summary||'Pris, utstyr og spesifikasjoner for '+title+'.'},carDetail(car,data));
  }
  const post = path.match(/^\/nyheter\/([a-z0-9-]+)\/$/);
  if (post) {
    const article = data.articles.find(item=>item.published && item.id===post[1]);
    if (!article) return null;
    return html({path,title:article.title,description:article.summary,type:'article'},articleDetail(article,data));
  }
  return null;
}

export function getPagePaths(data) {
  return [...Object.keys(primaryPages),...data.cars.map(car=>carHref(car.id)),...publishedArticles(data).map(article=>articleHref(article.id))];
}

export const errorPage = () => html({path:'/404/',title:'Fant ikke siden'},
  '<section class="wrap page-head"><h1>Fant ikke siden</h1><p>Adressen kan ha blitt endret.</p><p><a class="button dark" href="/biler/">Gå til biloversikten</a></p></section>');
