import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { checklist, comparisonSuggestions, httpsUrl, mobileResults, modelSuggestions, modelVariants, nearbyFilters, normalizeJourney, normalizeNote,
  priceWatch, quoteTotal, sharedRoute, validCatalog } from '../mobile/web/logic.js';
import { createBackup, mergeBackup, parseBackup } from '../public/journey-backup.js';
import { defaultCostSettings } from '../public/purchase.js';
import { ownershipScenarios } from '../mobile/web/ownership.js';
import { publicCatalog } from '../src/site.mjs';
import { mobileCatalog } from '../src/mobile-catalog.mjs';
import { catalogFilters, resultHighlight, serviceIntervalLabel } from '../public/core.js';
import { catalogHighlightFor, serviceComparisonLabel, serviceFilterFields, servicePanel, toggleServicePreset } from '../public/specs.js';
import { localBundle } from '../src/local-bundle.mjs';

const catalog = publicCatalog(JSON.parse(await readFile(new URL('../content/catalog.json', import.meta.url), 'utf8')));

test('the local app bundle resolves multiline named imports with aliases', () => {
  const logic = localBundle('logic', 'export const searchPageSize = 18;\nexport const cap = 90;');
  const app = localBundle('app', "import { cap,\n  searchPageSize as pageSize } from 'logic';\nexport const sizes = [pageSize, cap];");
  const modules = {};
  Function('modules', logic + app)(modules);
  assert.deepEqual(modules.app.sizes, [18,90]);
});

test('mobile search offers model names and separates a typo suggestion from actual matches',()=>{
  assert.equal(modelSuggestions(catalog.cars,'Volvo EX')[0],'Volvo EX30');
  assert.deepEqual(mobileResults(catalog,{q:'Volov EX30'}).cars,[]);
  assert.deepEqual(modelSuggestions(catalog.cars,'Volov EX30',true),['Volvo EX30']);
  assert.deepEqual(modelSuggestions(catalog.cars,'X',true),[]);
});

test('the comparison picker suggests distinct models of the same type within the search limits',()=>{
  const date = '2026-12-27';
  const base = {...catalog.cars[0],id:'chosen',model:'A',price:400000,verified:true,checked:date,priceUntil:null,
    availability:'Oppført for salg',body:'SUV',fuel:'Elbil',range:490};
  const cars = [base,
    {...base,id:'same-model',trim:'Annen variant'},
    {...base,id:'b-far',model:'B',price:420000},
    {...base,id:'b-close',model:'B',price:405000},
    {...base,id:'c',model:'C',price:410000},
    {...base,id:'saved',model:'D'},
    {...base,id:'wrong-body',model:'E',body:'Sedan'},
    {...base,id:'short-range',model:'F',range:410},
    {...base,id:'over-budget',model:'G',price:600000},
    {...base,id:'incoming',model:'H',availability:'Kommende'},
    {...base,id:'uncertain',model:'I',verified:false},
    {...base,id:'other-fuel',model:'J',fuel:'Diesel'}
  ];
  const data = {cars,offers:[]};
  const ids = (filters)=>comparisonSuggestions(data,[base],[cars[5]],filters,date).map(car=>car.id);
  assert.deepEqual(ids({q:'A',range:'450',price:'500000'}),['b-close','c']);
  assert.deepEqual(ids({range:'450',price:'500000',estimate:'1'}),['b-close','c','uncertain']);
  assert.equal(comparisonSuggestions(data,[],[],{},date).length,3);
});

test('service filters and sorting use documented limits in the mobile catalog',()=>{
  const common = {...catalog.cars[0],serviceMonths:null,serviceKm:null,servicePlan:null,serviceSource:null};
  const source = 'https://example.com/service';
  const data = mobileCatalog({...catalog,offers:[],cars:[
    {...common,id:'fixed',serviceMonths:24,serviceKm:30000,serviceSource:source},
    {...common,id:'time-only',serviceMonths:36,serviceSource:source},
    {...common,id:'by-task',servicePlan:'Etter vedlikeholdsplan',serviceSource:source},
    {...common,id:'unknown'}
  ]});
  const ids = filters => mobileResults(data,{...catalogFilters(filters),show:'variants'}).cars.map(car=>car.id);
  assert.deepEqual(ids({serviceMonths:'24',serviceKm:'30000'}),['fixed']);
  assert.deepEqual(ids({serviceMonths:'24',sort:'serviceMonths'}),['time-only','fixed']);
  assert.deepEqual(ids({servicePlan:'Etter vedlikeholdsplan'}),['by-task']);
  assert.deepEqual(ids({servicePlan:'Ikke bekreftet'}),['unknown']);
  assert.deepEqual(catalogFilters({serviceMonths:'121',serviceKm:'-15000',servicePlan:'ugyldig'}),{});
  assert.equal(data.cars[0].serviceSource,source);
  assert.match(serviceIntervalLabel(data.cars[0]),/^24 mnd\. eller 30\s000 km$/);
  assert.equal(catalogHighlightFor(data.cars[2],'service',{}).value,'Etter vedlikeholdsplan');
});

test('service shortcuts are removable and contextual highlights respect the chosen display',()=>{
  const input = {value:''};
  const form = {elements:{serviceMonths:input}};
  const button = {dataset:{serviceField:'serviceMonths',serviceValue:'24'}};
  toggleServicePreset(form,button);
  assert.equal(input.value,'24');
  assert.match(serviceFilterFields({serviceMonths:input.value}),/data-service-value="24" aria-pressed="true"/);
  assert.equal(resultHighlight({serviceMonths:input.value}),'service');
  assert.equal(resultHighlight({sort:'serviceKm'}),'service');
  assert.equal(resultHighlight({serviceMonths:input.value,highlight:'winter'}),'winter');
  toggleServicePreset(form,button);
  assert.equal(input.value,'');
  assert.equal(resultHighlight({serviceMonths:input.value}),'');
  const indicator = {serviceMonths:24,servicePlan:'Etter serviceindikator'};
  assert.match(serviceComparisonLabel(indicator),/24 mnd\. · Etter serviceindikator/);
  assert.doesNotMatch(servicePanel(indicator,'',''),/<dt>Kjørelengde<\/dt>/);
  assert.match(servicePanel({serviceMonths:24,serviceKm:30000},'',''),/Service ved grensen du når først/);
});

test('the website and mobile apps share the same palette and launch colors', async () => {
  const paths=['public/palette.css','public/style.css','mobile/web/app.css','mobile/web/index.html',
    'mobile/android/app/src/main/res/values/resources.xml','mobile/android/app/src/main/res/values-night/colors.xml',
    'mobile/ios/App/Assets.xcassets/Paper.colorset/Contents.json'];
  const [palette,site,app,appPage,android,androidDark,ios]=await Promise.all(paths.map(path=>readFile(new URL('../'+path,import.meta.url),'utf8')));
  const lightPalette=palette.match(/^:root\s*\{[^}]+\}/)?.[0];
  assert.ok(lightPalette);
  const colors=Object.fromEntries([...lightPalette.matchAll(/(--[\w-]+):([^;]+);/g)].map(([,name,value])=>[name,value]));
  const darkPalette=palette.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*:root\[data-color-scheme="system"\]\s*\{([^}]+)\}/)?.[1];
  const darkSurface=darkPalette?.match(/--surface:(#[\da-f]{6});/)?.[1];
  assert.ok(darkSurface);
  assert.match(appPage,/<html[^>]+data-color-scheme="system"/);
  assert.match(site,/^@import "\.\/palette\.css";/);
  for (const name of Object.keys(colors)) {
    assert.ok(!site.includes(name+':') && !app.includes(name+':'),name);
  }
  assert.ok(android.toLowerCase().includes('<color name="paper">'+colors['--surface']+'</color>'));
  assert.ok(android.toLowerCase().includes('<color name="icon_background">'+colors['--brand']+'</color>'));
  assert.ok(android.toLowerCase().includes('<color name="navigation_background">'+colors['--dark']+'</color>'));
  assert.ok(android.toLowerCase().includes('<color name="system_accent">'+colors['--accent']+'</color>'));
  assert.ok(android.includes('<item name="android:colorAccent">@color/system_accent</item>'));
  assert.ok(androidDark.toLowerCase().includes('<color name="paper">'+darkSurface+'</color>'));
  const paper=JSON.parse(ios).colors;
  const iosSurface=entry=>'#'+['red','green','blue'].map(channel=>Math.round(Number(entry.color.components[channel])*255).toString(16).padStart(2,'0')).join('');
  const iosLight=paper.find(entry=>!entry.appearances?.length);
  const iosDark=paper.find(entry=>entry.appearances?.some(appearance=>appearance.appearance==='luminosity' && appearance.value==='dark'));
  assert.ok(iosLight && iosDark);
  assert.equal(iosSurface(iosLight),colors['--surface']);
  assert.equal(iosSurface(iosDark),darkSurface);
});

test('a nearby budget or range changes one filter and predicts the model count',()=>{
  const date='2026-12-27';
  const common=catalog.cars[0];
  const data={cars:[
    {...common,id:'above',model:'Alfa',availability:'Oppført for salg',price:310000,verified:true,checked:date,range:505,priceUntil:null},
    {...common,id:'shorter',model:'Beta',availability:'Oppført for salg',price:295000,verified:true,checked:date,range:490,priceUntil:null},
    {...common,id:'unknown',model:'Gamma',availability:'Oppført for salg',price:null,verified:true,checked:date,range:510,priceUntil:null}
  ],offers:[]};
  const filters={availability:'I salg',price:'300000',range:'500'};
  assert.deepEqual(nearbyFilters(data,filters,date).map(({key,value,count})=>[key,value,count]),
    [['range','490',1],['price','310000',1]]);
  assert.deepEqual(nearbyFilters(data,{...filters,q:'ukjent'},date),[]);
});

test('quotes migrate, keep delivered totals and restore as distinct offers without exporting private data by default',()=>{
  const previous = normalizeJourney({favorites:['car'],notes:{car:{price:400000,until:'2027-01-01',text:'Notat'}}});
  assert.equal(previous.quotes.car[0].id,'tidligere-tilbud');
  previous.quotes.car.push({id:'butikk',dealer:'Sentrum',price:415000,fees:2000,tires:'extra',tiresPrice:10000});
  assert.equal(quoteTotal(previous.quotes.car[1]),427000);
  assert.equal(createBackup(previous,false).quotes,undefined);
  const incoming=parseBackup(JSON.stringify(createBackup(previous,true)));
  const merged=mergeBackup(normalizeJourney(null),incoming);
  assert.equal(merged.quotes.car.length,2);
  assert.equal(merged.notes.car.text,'Notat');
  assert.equal(mergeBackup(previous,incoming).quotes.car.length,2);
  assert.equal(normalizeJourney({...previous,quotes:{car:[]}}).quotes.car.length,0);
});

test('saved prices keep the first observation and reject unverified or older data',()=>{
  const checked={value:400000,checked:'2026-12-22',source:'https://www.volvocars.com/no/',verified:true};
  const initial=priceWatch(null,checked);
  assert.equal(priceWatch(initial,{...checked,value:300000,verified:false}),initial);
  assert.equal(priceWatch(initial,{...checked,checked:'2026-12-21',value:300000}),initial);
  assert.equal(priceWatch(initial,{...checked,checked:'2026-12-27',value:390000}).latest.value,390000);
  assert.equal(priceWatch(initial,{...checked,checked:'2026-12-27',value:390000}).first.value,400000);
});

test('the same car has ordered ownership scenarios and a fixed introductory rate',()=>{
  const car = {price:400000,resalePercent:50,powerShare:100,energyUse:18,insuranceAnnual:10000,serviceAnnual:5000,
    promotion:{minDeposit:10,loanYears:5,rate:2,afterRate:7,months:12,setup:0,monthlyFee:0}};
  const [low,expected,high]=ownershipScenarios(defaultCostSettings,car);
  assert.ok(low.estimate.monthly<expected.estimate.monthly && expected.estimate.monthly<high.estimate.monthly);
  assert.equal(high.inputs.promotion.rate,2);
  assert.equal(high.inputs.promotion.afterRate,8);
  assert.equal(low.inputs.resalePercent,55);
});

test('shared routes accept exact variants and only the configured web origin',()=>{
  const origin='https://bilkjopsguiden.no';
  assert.deepEqual(sharedRoute(origin+'/biler/volvo-ex30-p5-core/',origin),{type:'detail',id:'volvo-ex30-p5-core'});
  assert.deepEqual(sharedRoute(origin+'/sammenlign/?biler=a,a,b,c,d',origin),{type:'compare',ids:['a','b','c']});
  assert.equal(sharedRoute('https://other.example/biler/a/',origin),null);
  assert.equal(sharedRoute(origin+'/biler/',origin),null);
  assert.equal(sharedRoute(origin+'/biler/constructor/',origin),null);
});

test('the existing public catalog is accepted by both mobile apps', () => {
  assert.equal(validCatalog(catalog), true);
  assert.equal(validCatalog({...catalog, version:2}), false);
  assert.equal(validCatalog({...catalog,cars:[catalog.cars[0],catalog.cars[0]]}), false);
});

test('mobile search includes stock cars and excludes upcoming cars by default', () => {
  const common = catalog.cars[0];
  const cars = [
    {...common,id:'in-stock',model:'Lagerbil',availability:'Lagerbil'},
    {...common,id:'on-sale',model:'Ordinær',availability:'Oppført for salg'},
    {...common,id:'future',model:'Kommende',availability:'Kommende'}
  ];
  const data = {...catalog,cars};
  assert.deepEqual(mobileResults(data,{availability:'I salg'}).cars.map(car=>car.id).sort(),['in-stock','on-sale']);
  assert.equal(mobileResults(data,{availability:'Kommende'}).cars[0].id,'future');
});

test('mobile journey persistence preserves notes and keeps comparison limited', () => {
  const [check] = checklist[0];
  const journey = normalizeJourney({
    favorites:['volvo','volvo','kia'],
    compare:['volvo','volvo','kia','toyota','bmw'],
    criteria:{price:350000,awd:true},
    notes:{volvo:{text:'Sjekk bagasjerommet',checks:[check,'ukjent']}}
  });
  assert.deepEqual(journey.favorites,['volvo','kia']);
  assert.deepEqual(journey.compare,['volvo','kia','toyota']);
  assert.equal(journey.criteria.awd,true);
  assert.deepEqual(journey.notes.volvo,{text:'Sjekk bagasjerommet',checks:[check],price:null,until:''});
  assert.equal(httpsUrl('https://www.naf.no/elbil'),'https://www.naf.no/elbil');
  assert.equal(httpsUrl('http://www.naf.no/elbil'),'');
});

test('variant switching keeps the same brand and model', () => {
  const car = catalog.cars.find(item => item.id === 'volvo-ex30-p5-core');
  const choices = modelVariants(catalog, car);
  assert.ok(choices.length > 1);
  assert.ok(choices.every(item => item.brand === 'Volvo' && item.model === 'EX30'));
  assert.ok(choices.some(item => item.id === car.id));
});

test('autosaved notes preserve new lines and accept only known checklist entries', () => {
  assert.deepEqual(normalizeNote('Sjekk bagasje\n', ['space','space','invalid']), {
    text:'Sjekk bagasje\n', checks:['space']
  });
  assert.equal(normalizeNote('A'.repeat(2001), []).text.length, 2000);
  assert.deepEqual(Object.keys(normalizeJourney({favorites:['volvo'],notes:{}}).costs), []);
});
