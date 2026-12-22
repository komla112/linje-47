import {createHash} from 'node:crypto';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export async function stampPwa(target,data) {
  const hash=createHash('sha256').update(JSON.stringify(data));
  const files=(await readdir(target)).filter(file=>/\.(?:js|css|html|webmanifest|svg)$/.test(file)).sort();
  for (const file of files) hash.update(await readFile(join(target,file)));
  hash.update(await readFile(new URL('./site.mjs',import.meta.url)));
  for (const file of ['app-192.png','app-512.png','app-mask-512.png']) hash.update(await readFile(join(target,'icons',file)));
  const path=join(target,'sw.js');
  const service=await readFile(path,'utf8');
  await writeFile(path,service.replace('__BILGUIDE_CACHE_VERSION__',hash.digest('hex').slice(0,16)));
}
