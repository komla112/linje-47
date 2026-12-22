import { cp, readFile, rm, stat } from 'node:fs/promises';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stampPwa } from '../src/pwa.mjs';
import { approvedStaticMedia, publicMediaCatalog } from '../src/media.mjs';
import { validate } from '../src/validate.mjs';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const target = join(root,'.cloudflare-assets');
const assets = join(root,'public');
const media = join(assets,'media');
const seed = JSON.parse(await readFile(join(root,'content/catalog.json'),'utf8'));
const issues = validate(seed,assets);
if (issues.length) throw new Error(issues.join('\n'));
for (const path of approvedStaticMedia) {
  if (!/^\/media\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/.test(path) || !(await stat(assets+path)).isFile()) {
    throw new Error('Ugyldig godkjent bilde: '+path);
  }
}
await rm(target,{recursive:true,force:true});
await cp(assets,target,{
  recursive:true,
  filter: path => !path.startsWith(media+sep) || approvedStaticMedia.has('/media/'+path.slice(media.length+1))
});
await stampPwa(target,publicMediaCatalog(seed,approvedStaticMedia));
await cp(join(root,'studio'),join(target,'_studio'),{recursive:true});
console.log('Statiske filer for Cloudflare er klare.');
