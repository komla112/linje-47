import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { publicCatalog, readCatalog, root, schema } from './build.mjs';
import { frame, home } from './public/view.js';
import { localBundle } from './src/local-bundle.mjs';
import { galleryPaths } from './src/media.mjs';
const output = resolve(process.argv[2] || join(root,'Bilkjopsguide.html'));
const publicDir = join(root,'public');
const data = publicCatalog(await readCatalog());
const originalPaths = new Set(['/brand.svg','/logo.svg','/media/fjord.webp',...data.cars.map(c=>c.image),...galleryPaths(data.cars),...data.articles.map(a=>a.image)].filter(Boolean));
const types = {'svg':'image/svg+xml','webp':'image/webp','png':'image/png','jpg':'image/jpeg','jpeg':'image/jpeg','avif':'image/avif'};
const dataURL = (bytes,type) => 'data:'+type+';base64,'+Buffer.from(bytes).toString('base64');
const files = Object.fromEntries(await Promise.all([...originalPaths].map(async path=>[path,dataURL(await readFile(publicDir+path),types[path.split('.').at(-1)])])));
const moduleNames = ['winter-data','core','catalog-version','winter','specs','purchase','journey-backup','view','purchase-view','purchase-app','finance-app','site-navigation','vehicle-tools','app'];
const code = Object.fromEntries(await Promise.all(moduleNames.map(async name=>[name,await readFile(join(publicDir,name+'.js'),'utf8')])));
const palette = await readFile(join(publicDir,'palette.css'),'utf8');
const style = (await readFile(join(publicDir,'style.css'),'utf8'))
  .replace('@import "./palette.css";',palette)
  .replace('/media/fjord.webp',files['/media/fjord.webp']);
const encodeJSON = value => JSON.stringify(value).replaceAll('<','\\u003C');
const bundle = name => localBundle(name,code[name],path=>path.slice(2,-3));
const start = String.raw`
const json = id => JSON.parse(document.getElementById('offline-'+id).textContent);
globalThis.bilguideOfflineAssets = json('assets');
const modules = Object.create(null);
const catalogData = json('catalog');
`;
const routeSetup = String.raw`
const view = modules.view;
const purchase = modules['purchase-view'];
const current = new URL(location.href);
const route = current.searchParams.get('side') || '/';
const paths = {
  '/':()=>view.home(catalogData,{offline:true}), '/biler/':()=>view.catalog(catalogData,{query:current.searchParams}),
  '/lagret/':()=>view.savedPage(),
  '/kampanjer/':()=>view.campaigns(catalogData), '/nyheter/':()=>view.news(catalogData),
  '/sammenlign/':()=>view.comparePage(), '/vintertest/':()=>view.winterPage(catalogData), '/finansiering/':()=>view.finance(), '/kjopsguide/':()=>view.guide(), '/om/':()=>view.about(catalogData),
  '/bilvelger/':()=>purchase.buyerPage(), '/eierkostnad/':()=>purchase.ownershipPage(catalogData,{query:current.searchParams}),
  '/personvern/':()=>view.privacy(), '/kontakt/':()=>view.contact()
};
const car = catalogData.cars.find(c=>route==='/biler/'+c.id+'/');
const article = catalogData.articles.find(a=>route==='/nyheter/'+a.id+'/');
if (route !== '/') {
  const content = Object.hasOwn(paths,route) ? paths[route]() : car ? view.carDetail(car,catalogData) : article ? view.articleDetail(article,catalogData) : '<div class="wrap page-head"><h1>Fant ikke siden</h1><a href="/">Gå til forsiden</a></div>';
  document.body.querySelector('#offline-page').innerHTML = view.frame({path:route},content);
}
document.body.dataset.previewRoute = route;
modules['site-navigation'].bindNewsCategories();
const schemaData = json('schema');
function visit(path) {
  const dest = new URL(path,'https://guide.invalid');
  if (dest.pathname === '/api/v1/catalog.json' || dest.pathname === '/api/v1/schema.json') {
    const blob = URL.createObjectURL(new Blob([JSON.stringify(dest.pathname.includes('schema')?schemaData:catalogData,null,2)],{type:'application/json'}));
    const link = document.createElement('a');
    link.href=blob;link.download=dest.pathname.split('/').at(-1);link.click();
    return;
  }
  const local = new URL(location.href);
  local.search=dest.search;local.searchParams.set('side',dest.pathname);local.hash=dest.hash;
  location.assign(local);
}
document.addEventListener('click',event=>{
  const link = event.target.closest('a');
  const address = link?.getAttribute('href');
  if (address?.startsWith('/') && !address.startsWith('//')) { event.preventDefault();visit(address); }
});
document.addEventListener('submit',event=>{
  if (!event.target.matches('.hero-search')) return;
  event.preventDefault();
  visit('/biler/?'+new URLSearchParams(new FormData(event.target)));
});
`;
const loader = '(()=>{\n'+start+moduleNames.filter(name=>name!=='app').map(bundle).join('')+routeSetup+bundle('app')+'\n})();';
const inlineLoader = loader.replace(/<\/script/gi,tag=>'<\\/'+tag.slice(2));
const fallback = frame({path:'/'},home(data,{offline:true})).replaceAll(/src="(\/media\/[^"]+|\/brand\.svg)"/g,(_,path)=>'src="'+files[path]+'"');
const html = '<!doctype html><html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bilkjøpsguiden</title><link rel="icon" type="image/svg+xml" href="'+files['/logo.svg']+'"><style>'+style+'</style></head><body><div id="offline-page">'+fallback+'</div><script id="offline-assets" type="application/json">'+encodeJSON(files)+'</script><script id="offline-schema" type="application/json">'+encodeJSON(schema)+'</script><script id="offline-catalog" type="application/json">'+encodeJSON(data)+'</script><script>'+inlineLoader+'</script></body></html>';
await writeFile(output,html);
console.log('Nettleserversjon skrevet til '+output);
