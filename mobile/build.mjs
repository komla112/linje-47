import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicCatalog, publicPath, readCatalog, root } from '../build.mjs';
import { approvedStaticMedia, galleryPaths, publicMediaCatalog } from '../src/media.mjs';
import { localBundle } from '../src/local-bundle.mjs';
import { validate } from '../src/validate.mjs';
import { mobileCatalog } from '../src/mobile-catalog.mjs';

const output = resolve(process.argv[2] || join(root, 'mobile/generated/site'));
const source = join(dirname(fileURLToPath(import.meta.url)), 'web');
const raw = await readCatalog();
const errors = validate(raw, publicPath);
if (errors.length) throw new Error(errors.join('\n'));

const configuredOrigin = process.env.BILGUIDE_PUBLIC_ORIGIN ?? 'https://bilkjopsguiden.no';
let origin = '';
if (configuredOrigin) {
  const url = new URL(configuredOrigin);
  if (url.protocol !== 'https:' || ![url.origin, url.origin + '/'].includes(url.href)) {
    throw new Error('BILGUIDE_PUBLIC_ORIGIN must be an HTTPS origin without a path, login or query.');
  }
  origin = url.origin;
}

const catalog = mobileCatalog(publicCatalog(publicMediaCatalog(raw, approvedStaticMedia)));
const photos = [...new Set([...catalog.cars.map(car=>car.image),...galleryPaths(catalog.cars)].filter(Boolean))];
const options = { origin, photos };
const js = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
const scriptPaths = [
  ...['winter-data', 'core', 'purchase', 'winter', 'specs', 'catalog-version', 'journey-backup'].map(name => [name, join(publicPath, name + '.js')]),
  ...['logic', 'ownership', 'journey-tools', 'app'].map(name => [name, join(source, name + '.js')])
];
const bundle = (await Promise.all(scriptPaths.map(async ([name, file]) =>
  localBundle(name, await readFile(file, 'utf8'), path => basename(path, '.js'))
))).join('');
const html = (await readFile(join(source, 'index.html'), 'utf8')).replace('__CONNECT_SRC__', origin || "'none'");
const palette = await readFile(join(publicPath, 'palette.css'), 'utf8');
const style = await readFile(join(source, 'app.css'), 'utf8');

await mkdir(output, { recursive: true });
await rm(join(output, 'media'), { recursive: true, force: true });
await mkdir(join(output, 'media'));
await Promise.all([
  writeFile(join(output, 'index.html'), html),
  writeFile(join(output, 'app.css'), palette + '\n' + style),
  writeFile(join(output, 'app.js'), '(()=>{\nconst modules=Object.create(null);\nconst build=' + js(options) +
    ';\nconst bundledCatalog=JSON.parse(' + js(js(catalog)) + ');\n' + bundle + '})();\n'),
  ...['/brand.svg', '/logo.svg', '/media/fjord.webp', ...photos].map(path => copyFile(publicPath + path, output + path))
]);
console.log('Mobilkatalog: ' + catalog.cars.length + ' varianter, ' + photos.length + ' godkjente bilbilder.');
