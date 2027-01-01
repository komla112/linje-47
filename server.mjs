import { createServer } from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentPath, createBuild, output, publicPath, readCatalog, root, swapBuild } from './build.mjs';
import { renderPage } from './src/site.mjs';
import { validate } from './src/validate.mjs';
import { catalogFilters, today } from './public/core.js';

const configuredPort = Number(process.env.BILGUIDE_PORT || 4311);
const host = '127.0.0.1';
const origin = 'http://' + host + ':' + configuredPort;
const draftPath = join(root,'.draft.json');
const studio = join(root,'studio');
const types = {'.html':'text/html; charset=utf-8','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.ico':'image/x-icon','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif'};
let active = false;
let revision = randomUUID();

async function currentDraft() {
  try { return { data:JSON.parse(await readFile(draftPath,'utf8')), draft:true }; }
  catch (error) { if (error.code!=='ENOENT') throw error; return { data:await readCatalog(), draft:false }; }
}

async function writeAtomic(path,bytes) {
  const temp = path + '-' + randomUUID();
  try {
    await writeFile(temp,bytes,{mode:0o600});
    await rename(temp,path);
  } finally {
    await rm(temp,{force:true});
  }
}

function json(res,status,data) {
  res.writeHead(status,{'Content-Type':types['.json'],'Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}

async function readBytes(req,limit) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Filen er for stor.'),{status:413});
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readBody(req) {
  const bytes = await readBytes(req,5_000_000);
  try { return JSON.parse(bytes.toString('utf8')); }
  catch { throw Object.assign(new Error('Forespørselen inneholder ugyldig JSON.'),{status:400}); }
}

const writeJson = (path,data) => writeAtomic(path,JSON.stringify(data,null,2)+'\n');

async function uploadImage(req,res) {
  const bytes = await readBytes(req,4 * 1024 * 1024);
  const mediaType = req.headers['content-type'];
  const signature = bytes.subarray(0,8).toString('hex');
  const formats = {
    'image/png': ['png', signature === '89504e470d0a1a0a'],
    'image/jpeg': ['jpg', signature.startsWith('ffd8ff')],
    'image/webp': ['webp', bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP']
  };
  const format = Object.hasOwn(formats,mediaType) ? formats[mediaType] : null;
  if (!format?.[1] || bytes.length < 12) return json(res,422,{message:'Velg et gyldig PNG-, JPEG- eller WebP-bilde.'});
  const id = createHash('sha256').update(bytes).digest('hex').slice(0,24);
  const path = '/media/bilde-'+id+'.'+format[0];
  await writeAtomic(publicPath+path,bytes);
  return json(res,201,{path});
}

async function admin(req,res,path) {
  if (req.method==='GET' && path==='/studio/api/draft') return json(res,200,{...await currentDraft(),revision});
  if (req.method==='POST' && path==='/studio/api/image') {
    if (req.headers.origin!==origin) return json(res,403,{message:'Åpne redigeringspanelet fra den lokale adressen.'});
    return uploadImage(req,res);
  }
  if (req.method!=='POST' || !['/studio/api/draft','/studio/api/publish'].includes(path)) return json(res,404,{message:'Ukjent adresse.'});
  if (req.headers.origin!==origin || !req.headers['content-type']?.startsWith('application/json')) return json(res,403,{message:'Åpne redigeringspanelet fra den lokale adressen.'});
  if (active) return json(res,409,{message:'En oppdatering kjøres allerede. Last inn siden på nytt etterpå.'});
  active=true;
  try {
    const body = await readBody(req);
    if (body.revision !== revision) return json(res,409,{message:'Innholdet er endret i en annen fane. Last siden på nytt før du lagrer.'});
    const data = body.data;
    const issues = validate(data,publicPath);
    if (issues.length) return json(res,422,{message:issues.slice(0,9).join('\n')});
    if (path==='/studio/api/draft') {
      await writeJson(draftPath,data);
    } else {
      const updated = {...data,updated:today(),publishedAt:new Date().toISOString()};
      const stage = join(root,'.dist-'+randomUUID());
      try {
        await createBuild(updated,stage);
        const previous = await readCatalog();
        await writeJson(contentPath,updated);
        try { await swapBuild(stage); }
        catch(error) { await writeJson(contentPath,previous); throw error; }
        await rm(draftPath,{force:true});
      } finally {
        await rm(stage,{recursive:true,force:true});
      }
    }
    revision = randomUUID();
    return json(res,200,{...await currentDraft(),revision});
  } finally {
    active=false;
  }
}

async function serve(req,res,folder,path) {
  const pathName = resolve(folder,'.'+path);
  if (pathName!==folder && !pathName.startsWith(folder+sep)) return json(res,404,{message:'Fant ikke siden.'});
  let file = pathName;
  let status = folder===output && path==='/404.html' ? 404 : 200;
  try {
    const directory = (await stat(file)).isDirectory();
    if (directory) file=join(file,'index.html');
    if (!(await stat(file)).isFile()) throw Object.assign(new Error('Not a file'),{code:'ENOENT'});
    if (folder===output && (directory && !path.endsWith('/') || path.endsWith('/index.html'))) {
      const target = new URL(origin);
      target.pathname = path.endsWith('/index.html') ? path.slice(0,-10) : path+'/';
      target.search = new URL(req.url,origin).search;
      res.writeHead(308,{Location:target.href});
      return res.end();
    }
  } catch (error) {
    if (error.code!=='ENOENT' && error.code!=='ENOTDIR') throw error;
    file=join(output,'404.html');
    status=404;
  }
  const buffer = await readFile(file);
  const cacheControl = folder===output && status===200 ? 'no-cache' : 'no-store';
  if (folder!==output || status===404) res.setHeader('X-Robots-Tag','noindex');
  res.writeHead(status,{'Content-Type':types[extname(file)] || 'application/octet-stream','Cache-Control':cacheControl});
  res.end(req.method==='HEAD' ? undefined : buffer);
}

export async function handleRequest(req,res) {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  try {
    if (req.headers.host!==host+':'+configuredPort) return json(res,403,{message:'Bruk den lokale adressen som vises i terminalen.'});
    const url = new URL(req.url,origin);
    const path = decodeURIComponent(url.pathname);
    if (path.startsWith('/studio/api/')) return await admin(req,res,path);
    if (!['GET','HEAD'].includes(req.method)) return json(res,405,{message:'Metoden støttes ikke.'});
    if (path==='/studio') {res.writeHead(302,{Location:'/studio/'});return res.end();}
    if (/^\/studio\/media\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/.test(path)) return await serve(req,res,publicPath,path.slice(7));
    if (path.startsWith('/studio/')) return await serve(req,res,studio,path.slice(7));
    const catalogQuery = path==='/biler/' && (url.searchParams.has('page') || Object.keys(catalogFilters(Object.fromEntries(url.searchParams))).length);
    const ownershipQuery = path==='/eierkostnad/' && url.searchParams.has('biler');
    if (catalogQuery || ownershipQuery) {
      const published = JSON.parse(await readFile(join(output,'api/v1/catalog.json'),'utf8'));
      const body = req.method==='HEAD' ? undefined : renderPage(path,published,{query:url.searchParams});
      res.writeHead(200,{'Content-Type':types['.html'],'Cache-Control':'no-cache'});
      return res.end(body);
    }
    return await serve(req,res,output,path);
  } catch (error) {
    if (!error.status) console.error(error);
    if (!res.headersSent) json(res,error.status||500,{message:error.status ? error.message : 'En feil oppstod. Se terminalen for detaljer.'});
    else res.end();
  }
}

async function start() {
  try { await stat(join(output,'index.html')); }
  catch {
    const stage = join(root,'.dist-'+randomUUID());
    try { await createBuild(await readCatalog(),stage); await swapBuild(stage); }
    finally { await rm(stage,{recursive:true,force:true}); }
  }
  const server = createServer(handleRequest);
  server.on('error', error => { console.error('Kunne ikke starte lokal nettside: '+error.message); process.exitCode=1; });
  server.listen(configuredPort,host,()=>console.log('Nettside: '+origin+'/\nRedigering: '+origin+'/studio/'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await start();
