import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../cloudflare/worker.mjs';
import { publicCatalog, readCatalog } from '../build.mjs';
import { articleHref, carHref, listResults, pageSize } from '../public/core.js';
import { catalogViewStamp, publishedArticles } from '../public/view.js';
import { siteOrigin, siteUrl } from '../src/seo.mjs';
import { getPagePaths, renderPage, sitemapXml } from '../src/site.mjs';

const catalog = await readCatalog();

test('every public page has unique metadata and can be discovered without JavaScript',async()=>{
  const mapPage = renderPage('/sidekart/',catalog);
  const paths = getPagePaths(catalog);
  const sitemap = [...sitemapXml(catalog).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1]);
  assert.deepEqual(sitemap,paths.map(siteUrl));
  assert.equal(new Set(sitemap).size,paths.length);

  const titles = new Set();
  const descriptions = new Set();
  for (const path of paths) {
    const html = renderPage(path,catalog);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
    assert.ok(title && !titles.has(title),path);
    assert.ok(description && !descriptions.has(description),path);
    titles.add(title);
    descriptions.add(description);
    assert.ok(html.includes(`<link rel="canonical" href="${siteUrl(path)}">`),path);
    assert.ok(html.includes(`<meta property="og:url" content="${siteUrl(path)}">`),path);
    assert.ok(html.includes('href="/sidekart/"'),path);
    assert.ok(mapPage.includes(`href="${path}"`),path);
    assert.doesNotMatch(html,/<meta name="robots" content="noindex/,path);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'];
    assert.equal(graph.find(item=>item['@type']==='WebPage').url,siteUrl(path));
    const breadcrumb = graph.find(item=>item['@type']==='BreadcrumbList');
    if (path!=='/') assert.equal(breadcrumb.itemListElement.at(-1).item,siteUrl(path));
  }

  for (const article of catalog.articles.filter(article=>!article.published)) {
    const path = articleHref(article.id);
    assert.equal(renderPage(path,catalog),null);
    assert.ok(!sitemap.includes(siteUrl(path)));
    assert.ok(!mapPage.includes(`href="${path}"`));
  }
  assert.ok(!sitemap.includes(siteUrl('/app/')));
  assert.ok(!mapPage.includes('href="/app/"'));
});


test('the buying guide links to the tools in context and keeps the mobile menu reachable without a script',()=>{
  const guide = renderPage('/kjopsguide/',catalog);
  const main = guide.match(/<main[^>]+>([\s\S]+)<\/main>/)[1];
  for (const path of ['/bilvelger/','/vintertest/','/finansiering/','/eierkostnad/']) {
    assert.ok(main.includes(`href="${path}"`),path);
  }
  assert.match(guide,/<a[^>]+href="\/sidekart\/"[^>]+data-menu-fallback/);
  assert.doesNotMatch(guide.match(/<header class="header">[\s\S]*?<\/header>/)[0],/data-open-menu|data-menu-fallback/);
  assert.match(guide,/<nav class="mobile-dock"[\s\S]*?data-menu-fallback[\s\S]*?data-open-menu[\s\S]*?<\/nav>/);
  assert.match(guide,/<nav class="crumb" aria-label="Brødsmuler"><ol role="list">/);
  assert.match(guide,/<span aria-current="page">Kjøpsguide<\/span>/);
});

test('the first step of the buyer form can submit catalog filters without JavaScript',()=>{
  const page = renderPage('/bilvelger/',catalog);
  const form = page.match(/<form id="buyer-form"[^>]*>[\s\S]*?<\/form>/)[0];
  assert.match(form,/<form[^>]+action="\/biler\/" method="get">/);
  const firstStep = form.split('<fieldset data-buyer-step="2"')[0];
  assert.match(firstStep,/<button[^>]+type="submit" id="buyer-next"><span>Vis i biloversikten<\/span>/);
  assert.match(firstStep,/<input[^>]+name="price"/);
  assert.match(firstStep,/<select name="fuel">/);
  assert.match(firstStep,/<input[^>]+name="verified" value="1">/);
  assert.match(firstStep,/<fieldset class="priorities" data-buyer-script hidden disabled>/);
  assert.match(form,/<fieldset data-buyer-step="2" tabindex="-1" hidden disabled>/);
});

test('the catalog displays the filters from the URL before JavaScript runs',()=>{
  const query = new URLSearchParams({price:'500000',fuel:'Elbil',verified:'1',boot:'525',sort:'price'});
  const page = renderPage('/biler/',catalog,{query});
  assert.match(page,/<input type="number" name="price" value="500000"/);
  assert.match(page,/<select name="fuel">[\s\S]*?<option value="Elbil" selected>Elbil<\/option>/);
  assert.match(page,/<input type="checkbox" name="verified" value="1" checked>/);
  assert.match(page,/<select name="boot">[\s\S]*?<option value="525" selected>525<\/option>/);
  assert.match(page,/<select name="sort" form="filters">[\s\S]*?<option value="price" selected>/);
  assert.match(page,/<div class="purchase-actions" data-catalog-fallback><button[^>]+type="submit">Bruk filtre<\/button><a class="text-link" href="\/biler\/">Nullstill filtre<\/a>/);
});

test('catalog pagination works without JavaScript and keeps the current filters',()=>{
  const filters = {fuel:'Elbil',sort:'range'};
  const query = new URLSearchParams({...filters,page:'2'});
  const page = renderPage('/biler/',catalog,{query});
  const expected = listResults(catalog,filters).cars.slice(pageSize,2*pageSize).map(car=>carHref(car.id));
  const links = [...page.matchAll(/<h3><a href="(\/biler\/[^"/]+\/)"/g)].map(match=>match[1]);
  assert.equal(expected.length,pageSize);
  assert.deepEqual(links,expected);
  assert.match(page,/<nav class="show-more catalog-pages" aria-label="Sider med bilresultater" data-catalog-fallback>/);
  assert.match(page,/<a class="button light" rel="prev" href="\/biler\/\?fuel=Elbil&amp;sort=range">/);
  assert.match(page,/<a class="button light" rel="next" href="\/biler\/\?fuel=Elbil&amp;sort=range&amp;page=3">/);
  assert.match(page,/<meta name="robots" content="noindex, follow">/);
  assert.ok(page.includes(`<link rel="canonical" href="${siteUrl('/biler/')}">`));
});

test('an ownership link keeps the chosen variants accessible without JavaScript',()=>{
  const [first,second] = catalog.cars;
  const query = new URLSearchParams({biler:[second.id,first.id,second.id,'ukjent-variant'].join(',')});
  const page = renderPage('/eierkostnad/',catalog,{query});
  const fallback = page.match(/<noscript>([\s\S]*?)<\/noscript>/)[1];
  const links = [...fallback.matchAll(/<a href="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(links,[carHref(second.id),carHref(first.id)]);
  assert.match(page,/<div class="ownership-picker" id="ownership-picker" hidden>/);
  assert.match(page,/<meta name="robots" content="noindex, follow">/);
});

test('brand jump links are stable when a brand is added and names need escaping',()=>{
  const anchors = html=>new Map([...html.matchAll(/<a href="(#merke-[^"]+)">([^<]+)<\/a>/g)]
    .map(([,fragment,label])=>[label,fragment]));
  const current = renderPage('/sidekart/',catalog);
  const newBrands = ['A 1','A_201','A & B'];
  const cars = newBrands.map((brand,index)=>({...catalog.cars[0],id:'test-brand-'+index,brand}));
  const changed = renderPage('/sidekart/',{...catalog,cars:[...cars,...catalog.cars]});
  const before = anchors(current);
  const after = anchors(changed);
  for (const [label,fragment] of before) assert.equal(after.get(label),fragment,label);
  assert.equal(new Set(after.values()).size,after.size);
  for (const fragment of after.values()) assert.ok(changed.includes(`id="${fragment.slice(1)}"`),fragment);
});

test('reading pages and entry calculators start with lightweight navigation and stylesheets',()=>{
  for (const path of ['/kjopsguide/','/sidekart/','/om/','/personvern/','/kontakt/','/finansiering/']) {
    const html = renderPage(path,catalog);
    assert.match(html,/<script type="module" src="\/guide-page\.js">/,path);
    assert.doesNotMatch(html,/<script type="module" src="\/app\.js">/,path);
    assert.match(html,/<link rel="preload" href="\/palette\.css" as="style"><link rel="stylesheet" href="\/style\.css">/,path);
  }
  const saved = renderPage('/biler/',catalog,{query:new URLSearchParams({saved:'1'})});
  const browse = renderPage('/biler/',catalog);
  assert.match(saved,/<title>Lagrede biler \| Bilkjøpsguiden<\/title>/);
  assert.match(saved,/<meta name="robots" content="noindex, follow">/);
  assert.match(browse,/<title>Nybiler og elbiler i Norge \| Bilkjøpsguiden<\/title>/);
  assert.match(browse,/<script type="module" src="\/app\.js">/);
  const home = renderPage('/',catalog);
  assert.match(home,/<form class="hero-search" action="\/biler\/" method="get"/);
  assert.match(home,/<script type="module" src="\/home-page\.js">/);
  assert.doesNotMatch(home,/<script type="module" src="\/app\.js">/);
});

test('saved journey has a dedicated noindex page and news use the lightweight entry',()=>{
  const saved = renderPage('/lagret/',catalog);
  assert.match(saved,/<meta name="robots" content="noindex, follow">/);
  for (const id of ['saved-resume','saved-grid','lagrede-sok','saved-backup']) assert.ok(saved.includes(`id="${id}"`),id);
  assert.doesNotMatch(saved,/id="filters"/);
  assert.ok(!getPagePaths(catalog).includes('/lagret/'));
  assert.match(renderPage('/biler/',catalog),/<a href="\/lagret\/"[^>]*>[^]*?id="dock-heart"/);
  for (const path of ['/nyheter/',articleHref(publishedArticles(catalog)[0].id)]) {
    const html = renderPage(path,catalog);
    assert.match(html,/<script type="module" src="\/news-page\.js">/);
    assert.doesNotMatch(html,/<script type="module" src="\/app\.js">/);
  }
});

test('home can retain its content when the catalog publication and pricing day match',()=>{
  const date='2026-12-30';
  const published=publicCatalog(catalog);
  const stamp=catalogViewStamp(catalog,date);
  assert.ok(stamp);
  assert.equal(stamp,catalogViewStamp(published,date));
  assert.notEqual(stamp,catalogViewStamp(published,'2026-12-31'));
  assert.notEqual(stamp,catalogViewStamp({...published,publishedAt:'2099-01-01T00:00:00.000Z'},date));
  assert.match(renderPage('/',catalog),/id="featured-cars" data-catalog-stamp="[0-9]+\/[0-9-]+"/);
});

test('vehicle pages include their own price data and lightweight entry',()=>{
  const car = catalog.cars[0];
  const html = renderPage(carHref(car.id),catalog);
  assert.match(html,/<script type="module" src="\/vehicle-page\.js">/);
  const payload = JSON.parse(html.match(/id="vehicle-purchase-data" type="application\/json">([^<]+)<\/script>/)[1]);
  assert.equal(payload.car.id,car.id);
  assert.equal(payload.car.price,car.price);
  assert.ok(payload.offers.every(offer=>offer.car===car.id));
});

test('structured article metadata safely represents the article and its publication date',()=>{
  const article = {...publishedArticles(catalog)[0],title:'Sitat & </script><script>'};
  const data = {...catalog,articles:[article]};
  const html = renderPage(articleHref(article.id),data);
  const { ['@graph']:graph } = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  const entity = graph.find(item=>item['@type']==='Article');
  assert.equal(entity.headline,article.title);
  assert.equal(entity.datePublished,article.date);
});

test('the Worker sends crawlers to canonical URLs and excludes work views',async()=>{
  const env = {SITE_INDEXABLE:'true'};
  const fetch = (path,origin=siteOrigin,options) => worker.fetch(new Request(origin+path,options),env);
  const car = carHref(catalog.cars[0].id);
  for (const alias of [`http://bilkjopsguiden.no${car}`,`https://www.bilkjopsguiden.no${car}`,
    siteUrl(car.slice(0,-1)),siteUrl(car+'index.html')]) {
    const response = await worker.fetch(new Request(alias+'?utm_source=test'),env);
    assert.equal(response.status,308,alias);
    assert.equal(response.headers.get('location'),siteUrl(car)+'?utm_source=test',alias);
  }
  const robots = await fetch('/robots.txt');
  assert.match(await robots.text(),/^User-agent: \*\n/);
  const map = await fetch('/sitemap.xml');
  assert.equal(await map.text(),sitemapXml(catalog));
  for (const path of ['/robots.txt','/sitemap.xml']) {
    const head = await fetch(path,siteOrigin,{method:'HEAD'});
    assert.equal(head.status,200);
    assert.equal(await head.text(),'');
  }
  for (const path of ['/biler/?saved=1','/biler/?q=volvo','/sammenlign/?biler='+catalog.cars[0].id]) {
    const response = await fetch(path);
    assert.equal(response.status,200);
    assert.match(await response.text(),/<meta name="robots" content="noindex, follow">/,path);
  }
  assert.doesNotMatch(await (await fetch('/biler/?utm_source=test')).text(),/<meta name="robots"/);
  assert.equal((await fetch(car,'https://bilkjopsguide-nett.example.workers.dev')).headers.get('X-Robots-Tag'),'noindex');
  const missing = await fetch('/side-som-ikke-finnes/');
  assert.equal(missing.status,404);
  assert.equal(missing.headers.get('X-Robots-Tag'),'noindex');
  assert.doesNotMatch(await missing.text(),/rel="canonical"/);
});
