import { carTitle } from '../public/core.js';

export const siteOrigin = 'https://bilkjopsguiden.no';
export const siteUrl = path => new URL(path,siteOrigin).href;
export const socialImage = '/social-card.jpg?v=2';
export const socialImageAlt = 'Bilkjøpsguiden. Finn bilen som passer deg. En bil langs en norsk fjord.';

const publisher = siteUrl('/#organization');
const website = siteUrl('/#website');

export function structuredData(page) {
  const url = siteUrl(page.path);
  const trail = [...(page.parents || []),[page.path,page.title]];
  const breadcrumbs = page.path==='/' ? [] : [{
    '@type':'BreadcrumbList', '@id':url+'#breadcrumb',
    itemListElement:trail.map(([path,name],index)=>({
      '@type':'ListItem', position:index+1, name, item:siteUrl(path)
    }))
  }];
  const entity = page.entity && {...page.entity,'@id':url+'#main-entity',url};
  return {'@context':'https://schema.org','@graph':[
    {'@type':'Organization','@id':publisher,name:'Enkelflyt AS',url:siteUrl('/om/'),logo:siteUrl('/publisher-logo.png')},
    {'@type':'WebSite','@id':website,name:'Bilkjøpsguiden',url:siteUrl('/'),inLanguage:'nb',publisher:{'@id':publisher}},
    {'@type':'WebPage','@id':url+'#webpage',url,name:page.title,description:page.description,inLanguage:'nb',isPartOf:{'@id':website},
      ...(breadcrumbs.length && {breadcrumb:{'@id':breadcrumbs[0]['@id']}}),
      ...(entity && {mainEntity:{'@id':entity['@id']}})},
    ...breadcrumbs,
    ...(entity ? [entity] : [])
  ]};
}

export function articleEntity(article,path) {
  return {'@type':'Article',headline:article.title,description:article.summary,
    datePublished:article.date,articleSection:article.category,inLanguage:'nb',
    publisher:{'@id':publisher},mainEntityOfPage:{'@id':siteUrl(path)+'#webpage'},
    ...(article.image && {image:siteUrl(article.image)})};
}

export function vehicleEntity(car,title) {
  return {'@type':'Vehicle',name:title,brand:{'@type':'Brand',name:car.brand},
    model:carTitle(car),vehicleConfiguration:car.trim,fuelType:car.fuel,
    ...(car.image && {image:siteUrl(car.image)})};
}

export function vehicleDescription(car) {
  const title = carTitle(car)+' '+car.trim;
  const facts = [
    car.range && ['Elbil','Ladbar hybrid'].includes(car.fuel) && car.range+' km elektrisk rekkevidde (WLTP)',
    car.drive?.toLowerCase(),
    car.boot && car.boot+' liter bagasjerom'
  ].filter(Boolean);
  return facts.length
    ? `${title} med ${facts.join(', ')}. Se prisstatus, utstyr og spesifikasjoner i Norge.`
    : `Se norsk prisstatus, utstyr og spesifikasjoner for ${title} hos Bilkjøpsguiden.`;
}

export const robotsTxt = (indexable=true) => indexable
  ? `User-agent: *\nDisallow: /studio/\nDisallow: /_studio/\nSitemap: ${siteUrl('/sitemap.xml')}\n`
  : 'User-agent: *\nDisallow: /\n';
