import {marketPrice, searchKey} from '../public/core.js';

// Les bare tabellverdier. Referanser til andre deler av nettsiden ignoreres.
// Kode fra kildene skal aldri kjøres, heller ikke ved en formatendring.
function table(html, name) {
  const marker = name+':{kol:';
  const start = html.indexOf(marker);
  const rows = html.indexOf(',rader:',start);
  const end = html.indexOf(']]}',rows);
  if (start<0 || rows<0 || end<0) throw Error('Mangler tabellen '+name);
  const keys = JSON.parse(html.slice(start+marker.length,rows));
  const values = html.slice(rows+7,end+2).replace(
    /"(?:[^"\\]|\\.)*"|[a-zA-Z_$][\w$]*|,\.(?=\d)/g,
    (word,pos,src)=>{
      if (word.startsWith('"') || ['true','false','null'].includes(word)) return word;
      if (word===',.') return ',0.';
      return src[pos+word.length]===':' ? JSON.stringify(word) : 'null';
    });
  return JSON.parse(values).map(row=>{
    if (row.length!==keys.length) throw Error('Feil kolonner i '+name);
    return Object.fromEntries(keys.map((key,i)=>[key,row[i]]));
  });
}

export function variants(html) {
  const models = new Map(table(html,'models').map(m=>[m.id,m]));
  const seen = new Set();
  return table(html,'variants').filter(v=>v.drivlinje==='Fullelektrisk').map(v=>{
    const m = models.get(v.modelId);
    const path = v.href.startsWith('./') ? m.href+v.href.slice(1) : v.href;
    if (!m.merke || !m.modell || !v.variantNavn || !/^\/[\w-]+\/[\w-]+(?:\/[\w-]+)?$/.test(path)
      || seen.has(path) || !(v.pris===null || Number.isFinite(v.pris) && v.pris>0)
      || typeof v.prelansering!=='boolean') throw Error('Uventet variant eller gjentatt adresse '+path);
    seen.add(path);
    return {path,brand:m.merke,model:m.modell,trim:v.variantNavn,price:v.pris,coming:v.prelansering};
  });
}

export function compareVariants(rows,data,links,date) {
  const byId=new Map(data.cars.filter(c=>c.fuel==='Elbil').map(c=>[c.id,c]));
  const known=new Map(Object.entries(links));
  for (const c of byId.values()) {
    const url=new URL(c.source);
    if (url.hostname==='nybilpriser.no' && !url.pathname.startsWith('/biler/') && !known.has(url.pathname)) known.set(url.pathname,c.id);
  }
  const result={matched:0,added:[],status:[],prices:[],absent:[]};
  const paths=new Set(rows.map(v=>v.path));
  for (const variant of rows) {
    const car=byId.get(known.get(variant.path));
    const item={...variant,url:'https://nybilpriser.no'+variant.path};
    if (!car) {
      const modelKey=searchKey(variant.brand+variant.model);
      const similar=data.cars.filter(c=>searchKey(c.brand+c.model)===modelKey).map(c=>c.id);
      result.added.push({...item,similar});
      continue;
    }
    result.matched++;
    const current=marketPrice(car,data.offers,date).value;
    const entry={...item,id:car.id,current,availability:car.availability,maker:car.maker};
    if (variant.coming!==(car.availability==='Kommende') || (variant.price==null)!==(current==null)) result.status.push(entry);
    else if (current!==variant.price) result.prices.push(entry);
  }
  for (const [path,id] of known) if (!paths.has(path)) result.absent.push({id,path});
  return result;
}

// Bare lenker på kildens eget domene. Ignorer sporingsparametre og fragmenter.
export function linksFrom(html,base,pattern) {
  const found=new Set();
  const origin=new URL(base).origin;
  const match=new RegExp(pattern,'i');
  for (const m of html.matchAll(/\bhref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))|<loc>([^<]+)<\/loc>/gi)) {
    const value=m[1] || m[2] || m[3] || m[4];
    if (!URL.canParse(value,base)) continue;
    const url=new URL(value,base);
    const path=url.pathname.replace(/\/+$/,'');
    if (url.origin===origin && !url.username && !url.password && match.test(path)) found.add(origin+path);
  }
  return [...found].sort();
}

export function headlines(html,base) {
  const entries=[];
  for (const [item] of html.matchAll(/<item\b[^>]*>[\s\S]*?<\/item>/gi)) {
    const url=item.match(/<link>\s*([^<]+)<\/link>/i)?.[1].trim();
    const title=item.match(/<title>([\s\S]*?)<\/title>/i)?.[1].replace(/<!\[CDATA\[|\]\]>/g,'').trim();
    if (title && URL.canParse(url) && new URL(url).origin===new URL(base).origin) entries.push({title,url});
  }
  if (entries.length) return entries;
  return linksFrom(html,base,'/[0-9]{5,}$').map(url=>({url,title:url.split('/').at(-2).replaceAll('-',' ')}));
}
