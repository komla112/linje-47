import { carTitle, catalogReview, normalize, servicePlans, today } from '/core.js';
import { esc, option } from '/view.js';
import { specs } from '/specs.js';
const $ = id => document.getElementById(id);
const e = esc;
const selectValues = {
  fuel:['Elbil','Ladbar hybrid','Hybrid','Bensin','Diesel'],
  body:['Småbil','Kompaktbil','SUV','Sedan','Stasjonsvogn','Flerbruksbil','Coupé','Kabriolet','Pickup','Personbil'],
  drive:['Forhjulstrekk','Bakhjulsdrift','Firehjulstrekk','Ikke oppgitt'],
  priceType:['Veiledende pris','Oppgitt pris','Kampanjepris','Konfiguratorpris','Pris avventes'],
  availability:['Oppført for salg','Lagerbil','Avklar med forhandler','Kommende'],
  category:['Kampanjer','Nye biler','Kjøpsråd','Marked'],
  kind:['Rente','Pris','Utstyr'],
  batteryBasis:['Netto','Brutto','Ikke spesifisert'],
  servicePlan:servicePlans
};

const optionalSpecs = specs.filter(spec=>!['fuel','body','drive'].includes(spec.key)).map(spec=>[spec.key,spec.label,spec.type==='number' ? 'number' : 'select']);
const fields = {
  cars:[['id','Unik adresse','text'],['brand','Bilmerke','text'],['model','Modell','text'],['trim','Modellvariant','text'],
    ['price','Pris (NOK)','number'],['priceType','Pristype','select'],['priceUntil','Siste dato for prisen','date'],['checked','Kontrolldato','date'],
    ['fuel','Drivstoff','select'],['body','Biltype','select'],['drive','Drivhjul','select'],['availability','Salgsstatus','select'],
    ['verified','Prisen er sjekket hos bilmerket','checkbox'],['featured','Plassering i utvalget','number'],
    ...optionalSpecs,['specSource','Teknisk kilde','url'],['dimensionsSource','Kilde for bilens mål','url'],['chargeTimeSource','Kilde for oppgitt ladetid','url'],['serviceSource','Servicekilde','url'],['serviceNote','Servicemerknad','textarea'],['source','Kildelenke','url'],['maker','Offisiell modellside','url'],['image','Bilde, f.eks. /media/min-bil.webp','text'],['imageSource','Bildekilde','url'],['note','Merknad','textarea']],
  offers:[['id','Unik adresse','text'],['car','Bilvariant','select'],['kind','Type','select'],['title','Tittel','text'],
    ['start','Startdato','date'],['end','Sluttdato','date'],['checked','Kontrolldato','date'],['source','Kilde','url'],['verified','Vilkårene er sjekket hos bilmerket','checkbox'],['archived','Arkiver kampanjen','checkbox'],['terms','Vilkår','textarea'],
    ['price','Kontanttilbud (NOK)','number','Pris'],['financePrice','Bilpris ved lån (NOK)','number','Rente'],
    ['rate','Kampanjerente (%)','number','Rente'],['afterRate','Rente etter kampanje (%)','number','Rente'],['effective','Effektiv rente i låneeksempel (%)','number','Rente'],
    ['months','Kampanjeperiode (måneder)','number','Rente'],['loanYears','Løpetid (år)','number','Rente'],['minDeposit','Minste egenkapital (%)','number','Rente'],
    ['setup','Etablering (NOK)','number','Rente'],['setupFinanced','Etableringsgebyret inngår i lånet','checkbox','Rente'],['monthlyFee','Termingebyr (NOK)','number','Rente']],
  articles:[['id','Unik adresse','text'],['title','Tittel','text'],['category','Kategori','select'],['date','Dato','date'],['published','Vis artikkelen på nettsiden','checkbox'],
    ['summary','Ingress','textarea'],['image','Bilde, f.eks. /media/min-bil.webp','text'],['imageSource','Bildekilde','url'],
    ['body','Brødtekst, én tom linje mellom hvert avsnitt','textarea'],['sources','Kilder, én linje per kilde i formatet Navn | https://adresse','textarea'],
    ['related','Relaterte bilvarianter','multiple']]
};

let data, revision, persistedDraft;
let tab = 'cars';
let editing = null;
let selected = null;
let dirtyCatalog = false;
let dirtyFields = false;
let busy = false;
let uploading = false;
let importedCars = [];
let imageLimit = 4 * 1024 * 1024;
let cloud = false;

const name = (item, group=tab) => group==='cars' ? carTitle(item)+' · '+item.trim : item.title;
const idFor = value => normalize(value).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,110);
const label = {cars:'bilvariant',offers:'kampanje',articles:'artikkel'};

function entries() {
  const search = normalize($('studio-search').value.trim());
  const review = catalogReview(data)[tab];
  $('review-label').hidden=!review;
  $('catalog-import').hidden=tab!=='cars';
  $('review-count').textContent=review ? review.length+(review.length===1?' oppføring til oppfølging':' oppføringer til oppfølging') : '';
  const items = ((review && $('review-only').checked) ? review : data[tab]).filter(item=>normalize(name(item)).includes(search));
  $('entries').innerHTML = items.map(item=>'<button type="button" aria-pressed="'+(item.id===selected)+'" data-id="'+e(item.id)+'">'+e(name(item))+
    (tab==='articles' && !item.published ? ' · Utkast' : tab==='offers' && item.archived ? ' · Arkivert' : '')+'</button>').join('') || '<p>Ingen treff.</p>';
  for (const button of document.querySelectorAll('[data-tab]')) button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
}

function setWorkspace(result) {
  ({data,revision,draft:persistedDraft}=result);
  cloud = result.hosting==='cloudflare';
  imageLimit = result.imageLimit || 4 * 1024 * 1024;
  $('publish').textContent = cloud ? 'Publiser endringer' : 'Bygg nettsiden';
  const context = $('studio-context');
  context.textContent = cloud ? 'Publisering oppdaterer nettsiden med én gang.' : 'Publisering her oppdaterer den lokale nettsiden.';
  if (result.lastPublished) {
    const date = new Intl.DateTimeFormat('nb-NO',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Oslo'});
    context.textContent += ' Sist publisert '+date.format(new Date(result.lastPublished))+'.';
  }
}

function status() {
  $('studio-status').textContent = dirtyFields ? 'Endringer i skjemaet må oppdateres før du kan lagre.' : dirtyCatalog ? 'Oppføringer er endret i denne fanen.' : persistedDraft ? 'Et lagret utkast er lastet inn.' : 'Viser innholdet fra siste bygg.';
  $('save').disabled = busy || dirtyFields || uploading;
  $('publish').disabled = busy || dirtyFields || uploading;
  $('catalog-import-save').disabled = busy || dirtyFields || uploading || !importedCars.length;
  $('remove').disabled = busy || uploading;
  $('editor-form').querySelector('[type=submit]').disabled = busy || uploading;
}

function fieldMarkup([key,title,type,condition]) {
  const value = editing[key] ?? '';
  let control;
  if (key==='image') {
    const preview = /^\/media\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/.test(value);
    const permission = cloud ? '<label for="image-permission">Grunnlag for publisering</label><select id="image-permission"><option value="">Velg grunnlag for nytt bilde</option>'+
      ['Eget bilde','Skriftlig tillatelse','Lisensiert bilde'].map(item=>option(item)).join('')+'</select>'+
      '<label for="image-reference">Referanse til lisens eller tillatelse</label><input id="image-reference" maxlength="300" placeholder="F.eks. vilkårssiden eller datoen for tillatelsen">' : '';
    return '<div class="wide image-field">'+permission+
      '<label>Bildefil<input type="file" id="image-upload" accept="image/jpeg,image/png,image/webp"></label>'+
      '<label>Bildebane<input name="image" value="'+e(value)+'" placeholder="/media/bilnavn.webp"></label>'+
      '<p id="image-status" aria-live="polite" class="source-meta">'+(cloud ? 'Velg grunnlag før opplasting. Bilder fra den opprinnelige katalogen vises offentlig når publiseringsretten er dokumentert.' : 'PNG, JPEG eller WebP. Store bilder tilpasses ved opplasting.')+'</p>'+
      '<img id="image-preview" alt="Valgt bilde" '+(preview ? 'src="/studio'+e(value)+'"' : 'hidden')+' width="260"></div>';
  }
  if (type==='select' || type==='multiple') {
    const choices = key==='car' || key==='related' ? data.cars.map(c=>[c.id,name(c,'cars')]) : selectValues[key].map(item=>[item,item]);
    control='<select name="'+key+'"'+(type==='multiple' ? ' multiple size="5"' : '')+'>'+ (type==='multiple' ? '' : option('','Velg')) + choices.map(([id,text])=>type==='multiple' ? '<option value="'+e(id)+'"'+(value.includes(id)?' selected':'')+'>'+e(text)+'</option>' : option(id,text,value)).join('')+'</select>';
  } else if (type==='textarea') {
    let text = value;
    if (key==='body') text=(editing.body||[]).join('\n\n');
    if (key==='sources') text=(editing.sources||[]).map(s=>s.label+' | '+s.url).join('\n');
    control='<textarea name="'+key+'">'+e(text)+'</textarea>';
  } else {
    control='<input name="'+key+'" type="'+type+'"'+(type==='checkbox' ? (value?' checked':'') : ' value="'+e(value)+'"')+(type==='number'?' step="any" min="0"':'')+(key==='id'&&selected?' readonly':'')+'>';
  }
  return '<label'+(type==='textarea'||type==='multiple'?' class="wide"':type==='checkbox'?' class="check-label"':'')+(condition?' data-for="'+condition+'"':'')+'>'+title+control+'</label>';
}

function conditional() {
  const form = $('editor-form');
  for (const field of form.querySelectorAll('[data-for]')) {
    field.hidden = field.dataset.for!==form.elements.kind?.value;
    field.querySelector('input').disabled = field.hidden;
  }
}

function openEntry(id) {
  if (dirtyFields && !window.confirm('Forkaste endringene i skjemaet?')) return false;
  selected=id;
  dirtyFields=false;
  editing=id ? structuredClone(data[tab].find(item=>item.id===id)) : tab==='cars' ? {fuel:'Elbil',priceType:'Veiledende pris',availability:'Oppført for salg',checked:today()} : tab==='offers' ? {start:today(),end:today(),checked:today(),kind:'Pris'} : {date:today(),category:'Nye biler',published:false,body:[],sources:[],related:[]};
  $('editor-title').textContent = id ? name(editing) : 'Ny '+label[tab];
  $('editor-form').hidden=false;
  $('remove').hidden=!id;
  $('fields').innerHTML=fields[tab].map(fieldMarkup).join('');
  conditional();
  entries();
  status();
  return true;
}
function clearEditor() {
  dirtyFields=false;
  selected=null;
  editing=null;
  $('editor-title').textContent='Velg en oppføring';
  $('editor-form').hidden=true;
  status();
  entries();
}

$('studio-tabs').addEventListener('click',event=>{
  const next=event.target.closest('[data-tab]')?.dataset.tab;
  if (!next || next===tab) return;
  if (dirtyFields && !window.confirm('Forkaste endringene i skjemaet?')) return;
  tab=next;
  $('studio-search').value='';
  clearEditor();
});
$('studio-search').addEventListener('input',entries);
$('review-only').addEventListener('change',entries);
$('add').addEventListener('click',()=>openEntry(null));
$('entries').addEventListener('click',event=>{
  const button=event.target.closest('[data-id]');
  if (button) openEntry(button.dataset.id);
});

$('editor-form').addEventListener('input',event=>{
  if (['image-upload','image-permission','image-reference'].includes(event.target.id)) return;
  dirtyFields=true;
  conditional();
  status();
});

async function preparePhoto(file) {
  if (file.size <= imageLimit) return file;
  if (file.size > 20 * 1024 * 1024) throw new Error('Velg et bilde under 20 MB.');
  const photo = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Bildet kunne ikke tilpasses.');
    for (const maxSide of [1600,1200,800]) {
      const scale = Math.min(1,maxSide/Math.max(photo.width,photo.height));
      canvas.width = Math.max(1,Math.round(photo.width*scale));
      canvas.height = Math.max(1,Math.round(photo.height*scale));
      context.drawImage(photo,0,0,canvas.width,canvas.height);
      const converted = await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.83));
      if (converted && converted.size <= imageLimit) return converted;
    }
    throw new Error('Bildet ble for stort etter tilpasning. Velg en mindre fil.');
  } finally { photo.close(); }
}

$('editor-form').addEventListener('change',async event=>{
  const input = event.target;
  if (input.id!=='image-upload' || !input.files[0] || uploading) return;
  const file = input.files[0];
  const feedback = $('image-status');
  const permission = $('image-permission')?.value;
  if (cloud && !permission) {
    feedback.textContent='Velg grunnlag for publisering og velg bildefilen på nytt.';
    input.value='';
    $('image-permission').focus();
    return;
  }
  const reference = $('image-reference')?.value.trim() || '';
  if (cloud && permission!=='Eget bilde' && !reference) {
    feedback.textContent='Legg inn en referanse til tillatelsen og velg bildefilen på nytt.';
    input.value='';
    $('image-reference').focus();
    return;
  }
  uploading=true;
  feedback.textContent='Laster opp bildet …';
  input.disabled=true;
  status();
  try {
    const photo = await preparePhoto(file);
    const headers = {'Content-Type':photo.type || 'application/octet-stream'};
    if (cloud) {
      headers['x-bilguide-image-permission']=permission;
      if (reference) headers['x-bilguide-image-reference']=encodeURIComponent(reference);
    }
    const uploaded = await request('image',{method:'POST',headers,body:photo});
    if (input.isConnected) {
      $('editor-form').elements.image.value=uploaded.path;
      const preview = $('image-preview');
      preview.src='/studio'+uploaded.path;
      preview.hidden=false;
      feedback.textContent='Bildet er klart. Oppdater oppføringen for å knytte det til innholdet.';
      dirtyFields=true;
    }
  } catch(error) { feedback.textContent=error.message; }
  finally { uploading=false; input.disabled=false; input.value=''; status(); }
});

$('fields').addEventListener('error',event=>{
  if (event.target.id==='image-preview') event.target.hidden=true;
},true);

$('editor-form').addEventListener('submit',event=>{
  event.preventDefault();
  if (uploading || busy) return;
  const form = $('editor-form');
  const field = name => form.elements[name];
  const updated=Object.fromEntries(fields[tab].map(([key,,type])=>{
    const input=field(key);
    if(input.disabled) return [key,null];
    if(type==='checkbox') return [key,input.checked];
    if(type==='number') return [key,input.value ? input.valueAsNumber : null];
    if(type==='multiple') return [key,[...input.selectedOptions].map(option=>option.value)];
    if(key==='body') return [key,input.value.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean)];
    if(key==='sources') return [key,input.value.split('\n').filter(line=>line.trim()).map(line=>{const [label,url]=line.split('|');return {label:label.trim(),url:url?.trim()||''};})];
    return [key,input.value.trim() || null];
  }));
  updated.id ||= idFor(tab==='cars'?[updated.brand,updated.model,updated.trim].join(' '):updated.title||'');
  if (!updated.id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(updated.id) || data[tab].some(item=>item.id===updated.id && selected!==item.id)) {
    $('studio-error').textContent='Oppgi en unik adresse med små bokstaver, tall og bindestrek.';
    return;
  }
  if(selected) data[tab]=data[tab].map(item=>item.id===selected ? updated : item);
  else data[tab].push(updated);
  dirtyCatalog=true;
  dirtyFields=false;
  $('studio-error').textContent='';
  openEntry(updated.id);
});

$('remove').addEventListener('click',()=>{
  if (!selected) return;
  if (tab==='cars' && (data.offers.some(item=>item.car===selected) || data.articles.some(item=>item.related.includes(selected)))) {
    $('studio-error').textContent='Fjern koblingen til kampanjer og artikler før du sletter bilvarianten.';
    return;
  }
  if (!window.confirm('Fjerne denne oppføringen fra utkastet?')) return;
  data[tab]=data[tab].filter(item=>item.id!==selected);
  dirtyCatalog=true;
  clearEditor();
});

async function request(path,options) {
  const response=await fetch('/studio/api/'+path,options);
  const payload=await response.json();
  if (!response.ok) throw new Error(payload.message);
  return payload;
}

async function save(path,candidate=data) {
  if (busy || dirtyFields || uploading) return false;
  busy=true;
  $('studio-error').textContent='';
  status();
  try {
    const result=await request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:candidate,revision})});
    setWorkspace(result);
    entries();
    dirtyCatalog=false;
    $('studio-error').classList.remove('error');
    $('studio-error').textContent=path==='draft'?'Utkastet er lagret.':cloud?'Endringene er publisert.':'Nettsiden er bygget med siste endringer.';
    return true;
  } catch(error) { $('studio-error').classList.add('error'); $('studio-error').textContent=error.message; return false; }
  finally { busy=false; status(); }
}

const importFile=$('catalog-file');
const importFeedback=$('catalog-import-status');
const existingCarIds=()=>new Set(data.cars.map(car=>car.id));
importFile.addEventListener('change',async()=>{
  importedCars=[];
  status();
  const file=importFile.files[0];
  importFeedback.textContent='';
  if (!file) return;
  try {
    if (file.size>4_000_000) throw new Error('Velg en katalogfil under 4 MB.');
    const catalog=JSON.parse(await file.text());
    if (file!==importFile.files[0]) return;
    if (catalog?.version!==1 || !Array.isArray(catalog.cars)) throw new Error('Filen må ha versjon 1 og en liste med bilvarianter.');
    const ids=new Set();
    for (const car of catalog.cars) {
      if (!car || typeof car.id!=='string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(car.id) || ids.has(car.id)) throw new Error('Hver bil i filen må ha en gyldig og unik adresse.');
      ids.add(car.id);
    }
    const existing=existingCarIds();
    importedCars=catalog.cars.filter(car=>!existing.has(car.id));
    importFeedback.textContent=`${importedCars.length} nye varianter. ${catalog.cars.length-importedCars.length} finnes allerede.`;
  } catch(error) {
    if (file===importFile.files[0]) importFeedback.textContent=error instanceof SyntaxError ? 'Filen inneholder ugyldig JSON.' : error.message;
  } finally { status(); }
});
$('catalog-import-save').addEventListener('click',async()=>{
  const existing=existingCarIds();
  const additions=importedCars.filter(car=>!existing.has(car.id));
  if (!additions.length) {
    importedCars=[];
    importFeedback.textContent='Alle variantene i filen finnes allerede.';
    status();
    return;
  }
  importFile.disabled=true;
  try {
    if (await save('draft',{...data,cars:[...data.cars,...additions]})) {
      importedCars=[];
      importFile.value='';
      importFeedback.textContent=`${additions.length} varianter er lagret i utkastet.`;
    }
  } finally { importFile.disabled=false; status(); }
});
$('save').addEventListener('click',()=>save('draft'));
$('publish').addEventListener('click',()=>save('publish'));
window.addEventListener('beforeunload',event=>{if(dirtyFields||dirtyCatalog)event.preventDefault();});
for (const id of ['save','publish','add','studio-search','studio-tabs']) $(id).inert=true;
try {
  setWorkspace(await request('draft'));
  $('catalog-import').inert=false;
  for (const id of ['save','publish','add','studio-search','studio-tabs']) $(id).inert=false;
  entries();
  status();
} catch(error) { $('studio-error').textContent=error.message; }
