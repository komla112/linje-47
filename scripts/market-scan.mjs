import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {setTimeout as pause} from 'node:timers/promises';
import {join} from 'node:path';
import {root,readCatalog} from '../build.mjs';
import {today} from '../public/core.js';
import {variants,compareVariants,linksFrom,headlines} from './market-data.mjs';

const config=async name=>JSON.parse(await readFile(join(root,'content',name+'.json'),'utf8'));
const sources=await config('market-sources');
const baseline=await config('market-baseline');
const catalog=await readCatalog();
const date=today();
const observed={};
const report={date,errors:[],sources:[],variants:null,newLinks:[],removedLinks:[],news:[]};

async function load(url) {
  const response=await fetch(url,{signal:AbortSignal.timeout(18000),headers:{'User-Agent':'Bilkjopsguide/1.0 (Norwegian car catalogue review)'}});
  if (!response.ok || new URL(response.url).protocol!=='https:') throw Error('HTTP '+response.status);
  return response.text();
}

async function inspect(name,url,extract,min=1) {
  try {
    const rows=extract(await load(url));
    if (rows.length<min) throw Error('Kun '+rows.length+' treff. Sjekk sideformatet.');
    report.sources.push({name,url,count:rows.length});
    return rows;
  } catch (error) {
    report.errors.push({name,url,error:error.message});
    return null;
  }
}

async function scanLinks({name,url,pattern,subpages},min) {
  const previous=baseline[url] || [];
  const links=await inspect(name,url,html=>linksFrom(html,url,pattern),min || Math.max(1,Math.ceil(previous.length*0.5)));
  if (!links) return;
  observed[url]=links;
  for (const link of links) if (!previous.includes(link)) report.newLinks.push({name,url:link});
  for (const link of previous) if (!links.includes(link)) report.removedLinks.push({name,url:link});
  if (subpages) {
    if (links.length>60) throw Error('For mange undersider hos '+name+'. Kontroller lenkemønsteret.');
    for (const link of links) {
      await pause(750);
      await scanLinks({name:name+' '+link.split('/').at(-2),url:link,pattern:subpages});
    }
  }
}

const listing=await inspect('Nybilpriser',sources.variants,variants,600);
if (listing) report.variants=compareVariants(listing,catalog,await config('variant-links'),date);

for (const url of sources.lists) await scanLinks({name:'Nybilvelgeren',url,pattern:'^/biler/[^/]+$'},url.endsWith('elbil')?150:35);
for (const site of sources.sites) await scanLinks(site);
for (const url of sources.news) {
  const items=await inspect('Nyheter',url,html=>headlines(html,url));
  if (!items) continue;
  const relevant=items.filter(item=>/lanser|kommer|premiere|ny[e -]|pris|norge|kina|kinesisk|introdu|bestill|forhandl|elbil|elektrisk|modell|xpeng|denza/i.test(item.title+' '+item.url));
  const known=new Set(baseline[url] || []);
  observed[url]=relevant.map(item=>item.url);
  report.news.push(...relevant.filter(item=>!known.has(item.url)));
}

const folder=join(root,'.market-review');
await mkdir(folder,{recursive:true});
const save=(file,obj)=>writeFile(join(folder,file+'.json'),JSON.stringify(obj,null,2)+'\n');
await save('report',report);
// Behold forrige sammenligningsgrunnlag ved kildefeil.
if (!report.errors.length) await save('observed',observed);
const v=report.variants;
const summary=[
  'Markedskontroll '+date,
  report.sources.length+' kilder lest, '+report.errors.length+' feil.',
  v ? v.matched+' varianter gjenkjent, '+v.added.length+' nye, '+v.status.length+' statusavvik, '+v.prices.length+' prisavvik og '+v.absent.length+' tidligere oppføringer uten treff.' : 'Variantlisten kunne ikke leses.',
  report.newLinks.length+' nye lenker, '+report.removedLinks.length+' fjernet, '+report.news.length+' aktuelle nyhetssaker.',
  ...report.errors.map(e=>e.url+' '+e.error),
  ...(v?.added || []).map(v=>v.brand+' '+v.model+' '+v.trim+' '+v.url),
  ...report.newLinks.map(l=>l.name+' '+l.url),
  'Se .market-review/report.json for detaljer.'
];
if (process.env.GITHUB_STEP_SUMMARY) {
  await writeFile(process.env.GITHUB_STEP_SUMMARY,summary.slice(0,4).join('\n\n')+'\n',{flag:'a'});
}
console.log(summary.join('\n'));
if (report.errors.length) process.exitCode=1;
