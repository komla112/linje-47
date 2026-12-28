import { cp, mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publishedArticles } from './public/view.js';
import { errorPage, getPagePaths, publicCatalog, renderPage, schema } from './src/site.mjs';
import { validate } from './src/validate.mjs';
import { stampPwa } from './src/pwa.mjs';
import { mobileCatalog } from './src/mobile-catalog.mjs';
export { publicCatalog, schema } from './src/site.mjs';

export const root = dirname(fileURLToPath(import.meta.url));
export const output = join(root,'dist');
export const contentPath = join(root,'content/catalog.json');
export const publicPath = join(root,'public');
export const readCatalog = async () => JSON.parse(await readFile(contentPath,'utf8'));

export async function createBuild(data, target) {
  const problems = validate(data,publicPath);
  if (problems.length) throw new Error(problems.join('\n'));
  await mkdir(target,{recursive:true});
  const mediaDir = join(publicPath,'media');
  const usedImages = new Set(['/media/fjord.webp',...data.cars.map(car=>car.image),...publishedArticles(data).map(article=>article.image)].filter(Boolean));
  await cp(publicPath,target,{
    recursive:true,
    filter:source=>!source.startsWith(mediaDir+sep) || usedImages.has('/media/'+source.slice(mediaDir.length+1))
  });
  const write = async (file,value) => {
    const path = join(target,file);
    await mkdir(dirname(path),{recursive:true});
    await writeFile(path,value);
  };
  await stampPwa(target,data);
  const published = publicCatalog(data);
  await Promise.all([
    write('api/v1/catalog.json',JSON.stringify(published)+'\n'),
    write('api/v1/mobile.json',JSON.stringify(mobileCatalog(published))+'\n'),
    write('api/v1/schema.json',JSON.stringify(schema,null,2)+'\n'),
    write('404.html',errorPage()),
    ...getPagePaths(data).map(path=>write(path.slice(1)+'index.html',renderPage(path,data)))
  ]);
}

export async function swapBuild(target) {
  const backup = target+'-previous';
  let previous = false;
  try { await rename(output,backup); previous=true; }
  catch (error) { if (error.code!=='ENOENT') throw error; }
  try { await rename(target,output); }
  catch (error) { if(previous) await rename(backup,output); throw error; }
  if (previous) await rm(backup,{recursive:true,force:true}).catch(()=>{});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = await readCatalog();
  const target = join(root,'.dist-'+process.pid+'-'+Date.now());
  try {
    await createBuild(data,target);
    await swapBuild(target);
    console.log('Bygget dist med '+data.cars.length+' bilvarianter, '+data.offers.filter(offer=>!offer.archived).length+' kampanjeoppføringer og '+publishedArticles(data).length+' artikler.');
  } finally {
    await rm(target,{recursive:true,force:true});
  }
}
