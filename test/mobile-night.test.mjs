import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { buyerRangeConflict, catalogStatus, clearSearchConstraints, costAnnouncement, focusScrollDelta, hasSearchConstraints, isSelectedSearchResult,
  keepUnavailableDraftFields, normalizeDrafts, normalizeJourney, normalizeSearchProgress, remainingCostDraft, resumableCostDraft, resumableCostDrafts, resumeOnHome, savedGarageFit } from '../mobile/web/logic.js';
import { changeHunt, hasHuntData, mergeMobileBackup, mobileBackup } from '../mobile/web/journey-tools.js';
import { ownershipInputs, ownershipPriceInfo } from '../mobile/web/ownership.js';
import { localBundle } from '../src/local-bundle.mjs';

async function mobileShell(bundledCatalog = {cars:[],offers:[]}, {origin = '', fetch, storage = new Map()} = {}) {
  const shared = ['winter-data','core','purchase','winter','specs','catalog-version','journey-backup'].map(name=>['public',name]);
  const mobile = ['logic','ownership','journey-tools','app'].map(name=>['mobile/web',name]);
  const sources = await Promise.all([...shared,...mobile].map(async ([dir,name])=>{
    const code = await readFile(new URL(`../${dir}/${name}.js`,import.meta.url),'utf8');
    return localBundle(name,code,path=>path.split('/').at(-1).replace('.js',''));
  }));
  const elements = Object.fromEntries(['screen','top','nav','sheet','toast','toast-message','toast-undo']
    .map(id=>[id,{innerHTML:'',dataset:{}}]));
  let markup = '';
  let pageElements = {};
  Object.defineProperty(elements.screen,'innerHTML',{
    get:()=>markup,
    set(html){
      markup = html;
      pageElements = Object.fromEntries([...html.matchAll(/\sid="([^"]+)"/g)]
        .map(([,id])=>[id,{innerHTML:'',scrollTop:0,focus(){},setAttribute(){}}]));
    }
  });
  const sheetListeners = new Map();
  elements.sheet.addEventListener = (event,listener)=>sheetListeners.set(event,listener);
  elements.sheet.querySelector = ()=>null;
  elements.sheet.showModal = ()=>{ elements.sheet.open = true; };
  elements.sheet.close = ()=>{
    elements.sheet.open = false;
    sheetListeners.get('close')();
  };
  elements.screen.focus = ()=>{};
  elements.toast.classList = {remove(){},add(){}};
  let width = 820;
  const mediaListeners = new Map();
  const matchMedia = query=>{
    const minWidth = Number(query.match(/([\d.]+)rem/)[1])*16;
    return {get matches(){ return width>=minWidth; },
      addEventListener:(_,listener)=>mediaListeners.set(listener,minWidth),
      removeEventListener:(_,listener)=>mediaListeners.delete(listener)};
  };
  const resize = next=>{
    const previous = width;
    width = next;
    for (const [listener,minWidth] of mediaListeners) {
      if ((previous>=minWidth)!==(next>=minWidth)) listener();
    }
  };
  const properties = new Map();
  const highlight = {};
  const documentListeners = new Map();
  const document = {getElementById:id=>elements[id] ?? pageElements[id],
    addEventListener:(event,listener)=>documentListeners.set(event,listener),
    querySelector:selector=>selector==='.search-highlight select' ? highlight : null,
    querySelectorAll:()=>[],
    documentElement:{dataset:{},style:{setProperty:(name,value)=>properties.set(name,value)}}};
  const messages = [];
  const context = {document,modules:{},build:{origin,photos:[]},bundledCatalog,fetch,AbortSignal,
    localStorage:{getItem:key=>storage.get(key) ?? null,setItem:(key,value)=>storage.set(key,value)},
    CSS:{escape:value=>value},
    matchMedia,cancelAnimationFrame(){},clearTimeout,setTimeout(){},TextEncoder,URLSearchParams,scrollY:0,
    FormData:class {
      constructor(form){
        this.entries = [...form.elements].filter(field=>!field.disabled && (field.type!=='checkbox' || field.checked));
      }
      *[Symbol.iterator](){
        for (const field of this.entries) yield [field.name,field.value];
      }
    },
    ResizeObserver:class { observe(){} },
    webkit:{messageHandlers:{bilGuide:{postMessage:message=>messages.push(message)}}}};
  context.window = context;
  const windowListeners = new Map();
  context.addEventListener = (event,listener)=>windowListeners.set(event,listener);
  context.scrollTo = (_,position)=>{ context.scrollY = position; };
  runInNewContext(sources.join(''),context);
  const clickAction = dataset=>documentListeners.get('click')({
    target:{closest:selector=>selector==='button[data-do]' ? {dataset} : null}
  });
  const input = target=>documentListeners.get('input')({target});
  const emitWindow = event=>windowListeners.get(event)();
  return {context,elements,messages,properties,document,resize,sheetListeners,clickAction,input,emitWindow};
}

test('the packaged app starts through the native bridge and shows the unfinished search',async()=>{
  const {context,elements,messages,properties} = await mobileShell();
  assert.equal(messages[0].type,'ready');
  context.bilGuideStart(JSON.stringify({searchProgress:{filters:{q:'Volvo EX30',price:389000}}}));
  assert.match(elements.screen.innerHTML,/data-do="resume-search"[\s\S]*Fortsett søket[\s\S]*Volvo EX30/);
  assert.ok(elements.screen.innerHTML.indexOf('id="home-search"') < elements.screen.innerHTML.indexOf('data-do="resume-search"'));
  assert.match(elements.screen.innerHTML,/<section[^>]+id="home-explore"/);
  assert.match(elements.top.innerHTML,/<img [^>]*\bsrc="brand\.svg"[^>]*\balt="Bilkjøpsguiden"/);
  context.bilGuideTextSize('200');
  assert.equal(properties.get('--text-size'),'200%');
  assert.equal(context.document.documentElement.dataset.largeText,'true');
  elements.sheet.open = true;
  elements['sheet-status'] = {textContent:''};
  context.bilGuideMessage('Ingen e-postapp er tilgjengelig.');
  assert.equal(elements['sheet-status'].textContent,'Ingen e-postapp er tilgjengelig.');
});

test('quick filters show their own values and the remaining filters use two removable chips',async()=>{
  const {context,document} = await mobileShell();
  context.bilGuideStart({searchProgress:{filters:{price:500000,fuel:'Elbil',range:400,brand:'Volvo',seats:5,show:'variants'}}});
  context.bilGuideRoute('search');
  const markup = document.getElementById('filter-pills').innerHTML;
  assert.equal([...markup.matchAll(/data-do="remove-filter"/g)].length,2);
  assert.match(markup,/data-do="filters-more"[^>]*>\+2 filtre/);
  assert.doesNotMatch(markup,/data-id="(?:price|range)"/);
  assert.equal(document.getElementById('quick-price').value,'500000');
  assert.equal(document.getElementById('quick-range').value,'400');
});

test('Saved keeps management collapsed and offers import in an empty list',async()=>{
  const {context,elements} = await mobileShell();
  context.bilGuideStart({});
  context.bilGuideRoute('saved');
  assert.match(elements.screen.innerHTML,/<details[^>]+id="backup-panel"><summary>Arkiv og sikkerhetskopi<\/summary>/);
  assert.match(elements.screen.innerHTML,/class="section saved-content"[\s\S]+data-do="backup-import"[^>]*>Importer sikkerhetskopi/);
});

test('an oversized private backup explains how to export without private details',async()=>{
  const {context,elements,messages,document,clickAction} = await mobileShell();
  const notes = Object.fromEntries(Array.from({length:260},(_,index)=>['bil-'+index,{text:'ø'.repeat(2000)}]));
  context.bilGuideStart({favorites:['bil-0'],notes});
  context.bilGuideRoute('saved');
  const privateOption = document.getElementById('backup-private');
  privateOption.checked = true;
  clickAction({do:'backup-export'});
  assert.match(elements['toast-message'].textContent,/fjerne avkryssingen for private opplysninger/);
  assert.equal(privateOption.checked,true);
  assert.equal(messages.some(item=>item.type==='export-backup'),false);
  privateOption.checked = false;
  clickAction({do:'backup-export'});
  const copy = JSON.parse(messages.find(item=>item.type==='export-backup').value);
  assert.deepEqual(copy.favorites,['bil-0']);
  assert.equal(Object.hasOwn(copy,'notes'),false);
});

test('moving the search list between the page and tablet pane preserves its scroll position',async()=>{
  const {context,elements,document,resize,sheetListeners} = await mobileShell();
  context.bilGuideStart({searchProgress:{filters:{q:'Volvo'},scroll:320}});
  context.bilGuideRoute('search');
  assert.equal(context.scrollY,320);
  context.scrollTo(0,510);

  resize(1180);
  assert.equal(document.getElementById('search-pane').scrollTop,510);
  assert.equal(context.scrollY,0);
  document.getElementById('search-pane').scrollTop = 190;

  elements.sheet.open = true;
  resize(820);
  assert.ok(document.getElementById('search-pane'));
  elements.sheet.open = false;
  sheetListeners.get('close')();
  assert.equal(document.getElementById('search-pane'),undefined);
  assert.equal(context.scrollY,190);
});

test('large text gives a tablet search one readable column and preserves its place',async()=>{
  const {context,document,resize,properties} = await mobileShell();
  resize(1180);
  context.bilGuideStart({searchProgress:{filters:{q:'Volvo'},scroll:380}});
  context.bilGuideRoute('search');
  assert.equal(document.getElementById('search-pane').scrollTop,380);

  context.bilGuideTextSize('200');
  assert.equal(properties.get('--text-size'),'200%');
  assert.equal(context.document.documentElement.dataset.largeText,'true');
  assert.equal(document.getElementById('search-pane'),undefined);
  assert.equal(context.scrollY,380);

  context.scrollTo(0,430);
  context.bilGuideTextSize('100');
  assert.equal(context.document.documentElement.dataset.largeText,'false');
  assert.equal(document.getElementById('search-pane').scrollTop,430);
});

test('an empty campaign search previews the model count after removing the campaign filter',async()=>{
  const car = {brand:'Volvo',model:'EX30',availability:'Oppført for salg',price:399000,fuel:'Elbil'};
  const cars = [{...car,id:'volvo-core',trim:'Core'},{...car,id:'volvo-plus',trim:'Plus'}];
  const {context,document,clickAction} = await mobileShell({cars,offers:[]});
  context.bilGuideStart({searchProgress:{filters:{q:'Volvo',offer:'1'}}});
  context.bilGuideRoute('search');
  assert.equal(document.getElementById('result-count').textContent,'0 varianter i salg');
  assert.match(document.getElementById('result-cards').innerHTML,/Fjern kravet til kampanje<\/strong><small>1 modell<\/small>/);

  clickAction({do:'relax-filter',id:'offer',value:''});
  assert.equal(document.getElementById('result-count').textContent,'1 modell i salg');
});

test('budget recovery can include estimates without increasing the budget or overriding verified prices',async()=>{
  const cars = [{id:'volvo-core',brand:'Volvo',model:'EX30',trim:'Core',availability:'Oppført for salg',
    price:349000,fuel:'Elbil',verified:false}];
  const {context,document,clickAction} = await mobileShell({cars,offers:[]});
  context.bilGuideStart({searchProgress:{filters:{price:'350000'}}});
  context.bilGuideRoute('search');
  const cards = document.getElementById('result-cards');
  assert.match(cards.innerHTML,/Ta med prisanslag<\/strong><small>1 modell<\/small>/);

  clickAction({do:'relax-filter',id:'estimate',value:'1'});
  assert.match(cards.innerHTML,/Pris må bekreftes/);
  assert.equal(document.getElementById('quick-price').value,'350000');

  const strict = await mobileShell({cars,offers:[]});
  strict.context.bilGuideStart({searchProgress:{filters:{price:'350000',verified:'1'}}});
  strict.context.bilGuideRoute('search');
  assert.doesNotMatch(strict.document.getElementById('result-cards').innerHTML,/Ta med prisanslag/);
});

test('resuming the same search from the home shortcut retains the filter draft until a new search',async()=>{
  const {context,elements,document,clickAction,input} = await mobileShell();
  context.bilGuideStart({searchProgress:{filters:{price:'350000'}}});
  clickAction({do:'resume-search'});
  const price = {name:'price',type:'number',value:'350000'};
  const priceMin = {name:'priceMin',type:'number',value:''};
  const estimate = {name:'estimate',type:'checkbox',value:'1',checked:false};
  const verified = {name:'verified',type:'checkbox',value:'1',checked:false};
  const scroll = {scrollTop:0};
  elements['filter-form'] = {id:'filter-form',elements:Object.assign([price,priceMin,estimate,verified],{price,priceMin,estimate,verified}),
    querySelector:()=>scroll,querySelectorAll:()=>[]};
  elements['filter-extra'] = {open:true};
  elements['apply-filters'] = {};
  elements['filter-error'] = {};
  price.form = elements['filter-form'];
  clickAction({do:'filters'});
  price.value = '420000';
  input(price);
  clickAction({do:'close'});
  clickAction({do:'tab',id:'home'});
  clickAction({do:'resume-search'});

  assert.equal(document.getElementById('quick-price').value,'350000');
  clickAction({do:'filters'});
  assert.match(elements.sheet.innerHTML,/name="price"[^>]+value="420000"/);
  clickAction({do:'close'});

  clickAction({do:'preset',id:'budget'});
  clickAction({do:'filters'});
  assert.match(elements.sheet.innerHTML,/name="price"[^>]+value="350000"/);
});

test('a search for every sale status can be saved and opened with a meaningful label',async()=>{
  const {context,document,messages,clickAction} = await mobileShell();
  context.bilGuideStart({searchProgress:{filters:{availability:''}}});
  clickAction({do:'resume-search'});
  clickAction({do:'save-search'});
  const saved = JSON.parse(messages.findLast(message=>message.type==='save').value);
  assert.deepEqual(saved.searches,[{query:'sort=featured',label:'Alle salgsstatuser'}]);
  clickAction({do:'open-search',id:'0'});
  assert.match(document.getElementById('filter-pills').innerHTML,/Fjern filter Alle salgsstatuser/);
});

test('the bundled header logo is copied and served as SVG on both mobile platforms',async()=>{
  const paths = ['mobile/build.mjs','mobile/ios/App/GuideController.swift',
    'mobile/android/app/src/main/java/no/bilkjopsguide/app/MainActivity.java','public/brand.svg'];
  const [bundle,ios,android,logo] = await Promise.all(paths.map(path=>readFile(new URL(`../${path}`,import.meta.url),'utf8')));
  assert.match(logo,/<svg\b/);
  assert.match(bundle,/['"]\/brand\.svg['"]/);
  assert.match(ios,/"brand\.svg"/);
  assert.match(ios,/"svg":\s*"image\/svg\+xml"/);
  assert.match(android,/path\.equals\("\/brand\.svg"\)[^\n]+"image\/svg\+xml"/);
});

test('the mobile search checkpoint preserves chosen filters and the list position',()=>{
  const saved = normalizeSearchProgress({
    filters:{q:'  Volvo EX30  ',price:'389000',availability:'',sort:'price',junk:'ignore',saved:'1'},
    count:36,scroll:683.5
  });
  assert.deepEqual(saved,{
    filters:{q:'Volvo EX30',price:'389000',availability:'',sort:'price'},count:36,scroll:684
  });
  assert.deepEqual(normalizeJourney({searchProgress:saved,resumeMode:'compare'}).searchProgress,saved);
});

test('cleared, malformed and legacy searches create no checkpoint',()=>{
  assert.equal(normalizeSearchProgress({filters:{q:' ',estimate:'1',sort:'toString'},scroll:-1}),null);
  assert.equal(normalizeSearchProgress({filters:{price:{toString:0},availability:'ukjent',verified:'0'}}),null);
  assert.equal(normalizeSearchProgress(null),null);
  assert.equal(normalizeJourney(null).searchProgress,null);
  assert.deepEqual(normalizeSearchProgress({filters:{range:'800'},count:40000,scroll:-1}),
    {filters:{q:'',range:'800',availability:'I salg',sort:'featured'},count:5000,scroll:0});
});

test('the prominent shortcut keeps cost drafts and can resume the last search or comparison',()=>{
  const state = normalizeJourney({searchProgress:{filters:{q:'Volvo'}}});
  assert.equal(resumeOnHome(state,true,true),'cost');
  assert.equal(resumeOnHome(state,false,true),'search');
  const compare = {...state,resumeMode:'compare'};
  assert.equal(resumeOnHome(compare,true,true),'compare');
  assert.equal(resumeOnHome({...state,resumeMode:'search'},true,true),'search');
  assert.equal(resumeOnHome({...state,resumeMode:'cost'},true,true),'cost');
  assert.equal(resumeOnHome(compare,false,false),'search');
  assert.equal(resumeOnHome(normalizeJourney(null),false,false),null);
});

test('standard price and selected quote survive switching to a campaign and restarting',()=>{
  const car = {id:'testbil',price:294900,fuel:'Elbil'};
  const offer = {id:'kampanje',car:car.id,kind:'Rente',verified:true,financePrice:285000,start:'2000-01-01',end:'2099-01-01'};
  const catalog = {cars:[car],offers:[offer]};
  const quote = {id:'mitt-tilbud',price:350000,fees:5000,tires:'extra',tiresPrice:10000};
  const standard = {price:310000,quoteId:quote.id,useQuote:false};
  const campaign = {price:290000,campaignSetup:3950,campaignFee:99};
  const state = normalizeJourney({costs:{[car.id]:{offerId:offer.id,...campaign,
    loanInputs:{'':standard,[offer.id]:campaign}}}});
  const fromCampaign = ownershipInputs(catalog,car,quote,state.costs[car.id]);
  const fromStandard = ownershipInputs(catalog,car,quote,state.costs[car.id],'');
  assert.deepEqual([fromCampaign.price,fromCampaign.campaignSetup,fromCampaign.campaignFee],[290000,3950,99]);
  assert.deepEqual([fromStandard.price,fromStandard.useQuote,fromStandard.quoteId],[310000,false,quote.id]);
  const usingQuote = ownershipInputs(catalog,car,quote,{price:350000,useQuote:true});
  assert.equal(usingQuote.price,365000);
  assert.equal(ownershipPriceInfo(usingQuote.price,usingQuote,quote,true).confirmed,true);
  assert.equal(ownershipInputs({...catalog,offers:[]},car,quote,state.costs[car.id]).price,310000);
});

test('electric range conflicts with fossil fuel and garage checks respect each saved dimension',()=>{
  assert.equal(buyerRangeConflict({fuel:'Hybrid',range:'300'}),true);
  assert.equal(buyerRangeConflict({fuel:'Diesel',priority:'range'}),true);
  assert.equal(buyerRangeConflict({fuel:'Ladbar hybrid',range:'60'}),false);
  assert.equal(buyerRangeConflict({fuel:'Bensin',priority:'price'}),false);
  const car = {lengthMm:4800};
  assert.equal(savedGarageFit(car,{}),null);
  assert.deepEqual(savedGarageFit(car,{length:500}),{checks:[['length',20]],missing:false,insufficient:false});
  assert.deepEqual(savedGarageFit(car,{width:210}),{checks:[['width',null]],missing:true,insufficient:false});
  assert.deepEqual(savedGarageFit(car,{length:470,width:210}),{
    checks:[['length',-10],['width',null]],missing:true,insufficient:true
  });
});

test('a hunt with only unfinished search can be archived and resumed privately',()=>{
  const current = normalizeJourney({searchProgress:{filters:{q:'EV3'}}});
  assert.equal(hasHuntData(current,[]),true);
  assert.equal(mobileBackup(current,true).searchProgress,undefined);
  const archived = changeHunt(current,[],{id:'first',name:'Familiebil',at:1});
  assert.equal(archived.state.searchProgress,null);
  assert.equal(mobileBackup(archived.state,false).archives,undefined);
  assert.equal(mobileBackup(archived.state,true).archives[0].state.searchProgress.filters.q,'EV3');
  const restored = changeHunt(archived.state,[],{id:'second',name:'Mellomperiode',at:2,reopen:'first'});
  assert.equal(restored.state.searchProgress.filters.q,'EV3');
});

test('importing a private archive retains the active search and restores the archived search independently',()=>{
  const local = normalizeJourney({searchProgress:{filters:{q:'Volvo'},count:36,scroll:420}});
  const original = normalizeJourney({searchProgress:{filters:{q:'EV3'},scroll:90}});
  const archived = changeHunt(original,[],{id:'familiebil',name:'Familiebil',at:1}).state;
  const imported = mergeMobileBackup(local,JSON.stringify(mobileBackup(archived,true))).state;
  assert.deepEqual(imported.searchProgress,local.searchProgress);
  assert.deepEqual(imported.archives[0].state.searchProgress,original.searchProgress);
  const reopened = changeHunt(imported,[],{id:'volvo-jakt',name:'Volvo',at:2,reopen:'familiebil'}).state;
  assert.deepEqual(reopened.searchProgress,original.searchProgress);
  assert.deepEqual(reopened.archives[0].state.searchProgress,local.searchProgress);
});

test('empty-result recovery clears constraints without losing the search text or display choices',()=>{
  const filters = {q:'Volvo',price:'1',range:'800',estimate:'1',availability:'Kommende',
    sort:'price',show:'variants',highlight:'range'};
  assert.equal(hasSearchConstraints(filters),true);
  assert.equal(hasSearchConstraints({q:'Ukjent',sort:'price',highlight:'range'}),false);
  const cleared = clearSearchConstraints(filters);
  assert.deepEqual(cleared,{q:'Volvo',availability:'I salg',sort:'price',show:'variants',highlight:'range'});
  assert.equal(hasSearchConstraints(cleared),false);
  assert.equal(hasSearchConstraints({availability:''}),true);
});

test('a focused field is revealed between bars and within the visual viewport',()=>{
  assert.equal(focusScrollDelta({top:460,bottom:514},70,480),34);
  assert.equal(focusScrollDelta({top:48,bottom:120},70,480),-22);
  assert.equal(focusScrollDelta({top:80,bottom:180},70,480),0);
  assert.equal(focusScrollDelta({top:140,bottom:640},70,480),70);
  assert.equal(focusScrollDelta({top:80,bottom:180},75,50),0);
});

const base = {id:'audi-q4-base',brand:'Audi',model:'Q4 e-tron',trim:'Base'};
const sport = {...base,id:'audi-q4-sport',trim:'Sport'};

test('the tablet marks the selected model in the collapsed list and the exact variant in the full list',()=>{
  assert.equal(isSelectedSearchResult(base,sport,true),true);
  assert.equal(isSelectedSearchResult(base,sport,false),false);
  assert.equal(isSelectedSearchResult(sport,sport,false),true);
  assert.equal(isSelectedSearchResult(base,{...sport,model:'Q6 e-tron'},true),false);
  assert.equal(isSelectedSearchResult(base,null,true),false);
});

test('cost announcements identify individual estimates and flag incomplete input and fees',()=>{
  const single = {car:base,estimate:{monthly:4000,missingFees:true}};
  assert.match(costAnnouncement({items:[single]}), /^Anslått eierkostnad 4\s000 kr per måned\. Anslag uten alle kampanjegebyrer\.$/);
  assert.match(costAnnouncement({items:[single,{car:sport,estimate:null}]}),/Audi Q4 e-tron Sport\. Beregningen trenger flere tall\.$/);
  assert.match(costAnnouncement({items:[{...single,quoteWarning:'Avklar gebyrer i tilbudet.'}]}),/Avklar gebyrer i tilbudet\.$/);
  assert.equal(costAnnouncement({sharedInvalid:true,items:[single]}),'Kontroller de felles tallene.');
});

test('a cost draft with a removed variant retains its original storage key when resumed',()=>{
  const drafts = new Map([[base.id,{}],[`${base.id},${sport.id}`,{}],['removed-variant',{}]]);
  assert.deepEqual(resumableCostDraft(drafts,new Map([[base.id,base]])),{
    key:`${base.id},${sport.id}`,ids:[base.id],missing:1,title:'Audi Q4 e-tron · Base'
  });
  assert.equal(resumableCostDraft(drafts,new Map()),null);
});

test('editing a partial draft retains the values for removed variants',()=>{
  const original = {entries:{'/years':'6',[base.id+'/price']:'350000',[sport.id+'/price']:'400000'},
    cars:[{id:base.id},{id:sport.id,open:true}],open:false};
  const visible = {entries:{'/years':'8',[base.id+'/price']:'355000'},cars:[{id:base.id}],open:true};
  const retained = keepUnavailableDraftFields(original,visible);
  assert.deepEqual(retained,{...visible,
    entries:{...visible.entries,[sport.id+'/price']:'400000'},cars:[{id:base.id},{id:sport.id,open:true}]});
});

test('saved drafts list every resumable calculation, newest first, with original variant order',()=>{
  const key = [base.id,sport.id,'removed'].join(',');
  const drafts = new Map([[key,{cars:[sport,base]}],[sport.id,{}],['removed',{}]]);
  const list = resumableCostDrafts(drafts,new Map([[base.id,base],[sport.id,sport]]));
  assert.deepEqual(list.map(draft=>draft.key),[sport.id,key]);
  assert.deepEqual(list[1].ids,[sport.id,base.id]);
  assert.equal(list[1].missing,1);
});

test('resuming a comparison draft keeps the chosen order when a variant returns',()=>{
  const other = {id:'volvo-ex30',brand:'Volvo',model:'EX30',trim:'Plus'};
  const key = [base.id,sport.id,other.id].sort().join(',');
  const original = {entries:{},cars:[{id:other.id},{id:base.id},{id:sport.id}]};
  const partial = keepUnavailableDraftFields(original,{entries:{},cars:[{id:other.id},{id:sport.id}]});
  const restoredDrafts = new Map(normalizeDrafts(JSON.parse(JSON.stringify([[key,partial]]))));
  const available = new Map([[other.id,other],[sport.id,sport]]);
  assert.deepEqual(resumableCostDraft(restoredDrafts,available).ids,[other.id,sport.id]);
  available.set(base.id,base);
  assert.deepEqual(resumableCostDraft(restoredDrafts,available).ids,[other.id,base.id,sport.id]);
  available.delete(other.id);
  assert.equal(resumableCostDraft(restoredDrafts,available).title,'Audi Q4 e-tron · 2 varianter');
});

test('saving a partial cost draft keeps unavailable variant inputs dormant until the car returns',()=>{
  const key = `${base.id},${sport.id}`;
  const draft = {entries:{'/years':'6',[base.id+'/price']:'350000',[sport.id+'/price']:'400000'},
    cars:[{id:sport.id,open:true},{id:base.id,open:false}],open:true};
  const deferred = remainingCostDraft(draft,key,[base.id]);
  assert.deepEqual(deferred,{...draft,entries:{'/years':'6',[sport.id+'/price']:'400000'},deferred:[sport.id]});

  const reopened = new Map(normalizeDrafts(JSON.parse(JSON.stringify([[key,deferred]]))));
  assert.deepEqual(reopened.get(key).deferred,[sport.id]);
  const available = new Map([[base.id,base]]);
  assert.equal(resumableCostDraft(reopened,available),null);
  available.set(sport.id,sport);
  assert.deepEqual(resumableCostDraft(reopened,available).ids,[sport.id,base.id]);
  assert.equal(remainingCostDraft(draft,key,[base.id,sport.id]),null);
});

test('a failed refresh preserves the installed catalog source',()=>{
  assert.equal(catalogStatus('bundled',undefined),'Katalogen følger med appen.');
  assert.match(catalogStatus('cache','pending'),/lagret kopi.*Ser etter en oppdatering/);
  assert.match(catalogStatus('cache','offline'),/lagret kopi.*Siste sjekk mislyktes/);
  assert.match(catalogStatus('online','current'),/oppdatert fra nett/);
});

test('coming back online retries a failed catalog check and replaces the cached data',async()=>{
  const car = {id:'volvo-ex30',brand:'Volvo',model:'EX30',trim:'Plus',body:'SUV',fuel:'Elbil',drive:'RWD',price:399000};
  const returning = {...car,id:'volvo-ex30-long-range',trim:'Long Range',price:429000};
  const bundled = {version:1,updated:'2026-12-27',cars:[car],offers:[]};
  const cached = {...bundled,updated:'2026-12-28'};
  const fresh = {...bundled,updated:'2026-12-29',cars:[{...car,price:389000},returning]};
  const key = 'bilkjopsguide.catalog.v1';
  const storage = new Map([[key,JSON.stringify(cached)]]);
  let online = false;
  let requests = 0;
  const fetch = async ()=>{
    requests++;
    if (!online) throw Error('offline fixture');
    return {ok:true,text:async()=>JSON.stringify(fresh)};
  };
  const {context,elements,document,clickAction,emitWindow} = await mobileShell(bundled,{origin:'https://guide.example',fetch,storage});
  const draft = {entries:{[returning.id+'/price']:'420000'},cars:[{id:car.id},{id:returning.id}],deferred:[returning.id]};
  context.bilGuideStart(null,JSON.stringify([[`${car.id},${returning.id}`,draft]]));
  assert.doesNotMatch(elements.screen.innerHTML,/data-do="resume-draft"/);
  clickAction({do:'info'});
  const status = document.getElementById('catalog-status');
  await new Promise(setImmediate);
  assert.match(status.textContent,/lagret kopi.*Siste sjekk mislyktes/);
  assert.deepEqual(JSON.parse(storage.get(key)),cached);
  assert.equal(requests,2);

  online = true;
  emitWindow('online');
  await new Promise(setImmediate);
  assert.equal(status.textContent,'Katalogen er oppdatert fra nett.');
  assert.deepEqual(JSON.parse(storage.get(key)),fresh);
  assert.equal(requests,3);

  emitWindow('online');
  assert.equal(requests,3);
  clickAction({do:'back'});
  assert.match(elements.screen.innerHTML,/data-do="resume-draft"/);
});
