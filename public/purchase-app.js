import { carHref, carOffers, carTitle, comparisonLimit, dateLabel, findCars, marketPrice, nok, decimal, pct, priceEvidence, priceProvenance, priceStatus, today } from './core.js';
import { carCard, carImage, esc, external, option } from './view.js';
import { buyerCriteria, buyerMatches, defaultOwnershipCar, ownershipAmountLabels, ownershipCost, priceWithAdditions, purchaseSelection } from './purchase.js';
import { driveChecklist, savedNote } from './journey-backup.js';

function loadSettings(key) {
  try { return JSON.parse(localStorage.getItem('bilguide:'+key)) || {}; }
  catch { return {}; }
}

function saveSettings(key,value) {
  try { localStorage.setItem('bilguide:'+key,JSON.stringify(value)); return true; }
  catch { return false; }
}

const shortlistKey = 'shortlist-v1';
const ownershipKey = 'ownership-v1';

export function shortlistEntries() {
  return loadSettings(shortlistKey);
}

export function ownershipDraft() {
  return loadSettings(ownershipKey);
}

function quoteSummary(entry) {
  if (!entry.price) return '';
  const until=entry.until && Number.isFinite(Date.parse(entry.until)) ? entry.until : '';
  const validity=until ? ' · '+(until<today()?'Utløpt':'Til '+dateLabel(until)) : '';
  return 'Eget tilbud '+nok(entry.price)+validity;
}

export function shortlistCard(car,entry, unavailable = false) {
  entry = savedNote(entry);
  const variant=esc(carTitle(car)+' '+car.trim);
  return `<details class="shortlist-details"><summary>${unavailable?'Prøvekjøring og tilbud for '+variant:'Prøvekjøring og tilbud<span class="visually-hidden"> for '+variant+'</span>'}<small data-shortlist-summary>${esc(quoteSummary(entry))}</small></summary>
    <form data-shortlist-car="${esc(car.id)}">
    <fieldset><legend>Sjekket på prøvekjøring</legend>${driveChecklist.map(([key,label])=>
      `<label class="check-label"><input type="checkbox" name="checks" value="${key}"${entry.checks?.includes(key)?' checked':''}> ${label}</label>`).join('')}</fieldset>
    <label>Egne notater<textarea name="notes" rows="3" maxlength="2000" placeholder="Hva fungerte? Hva vil du sjekke igjen?">${esc(entry.text)}</textarea></label>
    <fieldset><legend>Skriftlig forhandlertilbud</legend><div class="shortlist-fields">
    <label>Kontantpris levert (kr)<input type="number" name="price" value="${esc(entry.price)}" min="1" max="25000000" inputmode="numeric" placeholder="Inkludert avtalte tillegg"></label>
    <label>Gyldig til<input type="date" name="until" value="${esc(entry.until)}"></label></div></fieldset>
    <div class="purchase-actions"><button class="button dark small" type="submit">Lagre</button>${unavailable?'':'<a class="text-link" href="/eierkostnad/?biler='+esc(car.id)+'">Beregn eierkostnad</a>'}</div>
    <p class="source-meta shortlist-status" role="status"></p></form></details>`;
}

export function bindShortlist(grid) {
  grid.addEventListener('submit',event=>{
    const form=event.target;
    if (!form.matches('[data-shortlist-car]')) return;
    event.preventDefault();
    const fields=new FormData(form);
    const price=form.elements.price.valueAsNumber;
    const entry={price:Number.isFinite(price)?price:null,until:fields.get('until'),
      notes:fields.get('notes').trim(),checks:fields.getAll('checks')};
    const collection=shortlistEntries();
    collection[form.dataset.shortlistCar]=entry;
    const saved=saveSettings(shortlistKey,collection);
    form.querySelector('.shortlist-status').textContent=saved?'Lagret på denne enheten.':'Nettleseren kunne ikke lagre endringen.';
    if (saved) form.closest('details').querySelector('[data-shortlist-summary]').textContent=quoteSummary(entry);
  });
}

const missingLabels = {price:'pris',range:'rekkevidde',seats:'antall seter',boot:'bagasjerom',tow:'tilhengervekt',availability:'tilgjengelighet'};

function bindBuyer(data,syncButtons) {
  const form = document.getElementById('buyer-form');
  if (!form) return;
  const key = 'buyer-v1';
  const fields = form.elements;
  const steps = [...form.querySelectorAll('[data-buyer-step]')];
  const output = document.getElementById('buyer-results');
  const preview = document.getElementById('buyer-preview');
  const count = document.getElementById('buyer-count');
  const more = document.getElementById('buyer-more');
  const grid = document.getElementById('buyer-confirmed');
  const alt = document.getElementById('buyer-uncertain');
  const submit = steps[1].querySelector('[type=submit]');
  const presets = [...form.querySelectorAll('[data-budget]')];
  const saved = buyerCriteria(loadSettings(key));
  for (const [name,value] of Object.entries(saved)) {
    if (fields[name].type==='checkbox') fields[name].checked=value;
    else fields[name].value=value;
  }
  let matches;
  const modelCount = n => n+(n===1?' modell':' modeller');
  const card = item => carCard(item.car,data,false,fields.priority.value);
  function update() {
    output.hidden=true;
    const electric = ['','Elbil','Ladbar hybrid'].includes(fields.fuel.value);
    document.getElementById('buyer-range').hidden=!electric;
    fields.range.disabled=!electric;
    const rangeChoice = form.querySelector('[name=priority][value=range]');
    rangeChoice.disabled=!electric;
    if (!electric && rangeChoice.checked) fields.priority.value='price';
    for (const btn of presets) btn.setAttribute('aria-pressed',String(btn.dataset.budget===fields.price.value));
    const needs = buyerCriteria({
      price:fields.price.value,fuel:fields.fuel.value,priority:fields.priority.value,
      verified:fields.verified.checked,range:electric?fields.range.value:null,
      boot:fields.boot.value,seats:fields.seats.value,tow:fields.tow.value,awd:fields.awd.checked
    });
    if ([...form.querySelectorAll('input[type=number]')].some(input=>!input.disabled && !input.validity.valid)) {
      count.textContent='Sjekk tallene i skjemaet';
      preview.replaceChildren();
      submit.textContent='Vis aktuelle biler';
      return;
    }
    saveSettings(key,needs);
    matches=buyerMatches(data,needs);
    const {confirmed,uncertain}=matches;
    const n=confirmed.length;
    submit.textContent=n?'Vis '+modelCount(n):'Se resultatet';
    const first=confirmed[0];
    let hint=uncertain.length ? modelCount(uncertain.length)+' til må avklares med forhandler.' : 'Vi viser én variant per modell.';
    if (!first) {
      const cheapest=needs.price && buyerMatches(data,{...needs,price:null,verified:true,priority:'price'}).confirmed[0];
      hint=cheapest && cheapest.price>needs.price
        ? 'Laveste pris vi har bekreftet med de andre kravene dine er '+nok(cheapest.price)+'.'
        : uncertain.length ? modelCount(uncertain.length)+' må avklares med forhandler.' : 'Prøv å endre ett krav om gangen.';
    }
    count.innerHTML='<h2>'+(n ? modelCount(n)+' passer' : 'Ingen sikre treff')+'</h2><p>'+esc(hint)+'</p>';
    if (!first) {
      preview.replaceChildren();
      return;
    }
    const {car,price}=first;
    const metric = {range:[car.range,'km'],space:[car.boot,'l'],towing:[car.tow,'kg']}[needs.priority];
    preview.innerHTML=(car.image?carImage(car,'cover',true):'')+
      '<p class="eyebrow">FØRSTE TREFF'+(car.image?.startsWith('/media/modell-')?' · KI-ILLUSTRASJON':'')+'</p>'+
      '<h3><a href="'+carHref(car.id)+'">'+esc(carTitle(car))+'</a></h3><p>'+esc(car.trim)+'</p>'+
      '<strong>'+nok(price)+(metric && metric[0]!=null?' · '+decimal(metric[0])+' '+metric[1]:'')+'</strong>'+
      '<small>'+esc(priceStatus(marketPrice(car,data.offers)))+'</small>';
  }
  function step(number) {
    steps.forEach((group,i)=>{group.hidden=group.disabled=i!==number-1;});
    document.getElementById('buyer-progress').textContent='Trinn '+number+' av 2';
    output.hidden=true;
    steps[number-1].focus({preventScroll:true});
    if (form.getBoundingClientRect().top<0) form.scrollIntoView({block:'start'});
  }
  function showNext(container,items,button,render) {
    const start=container.childElementCount;
    const batch=items.slice(start,start+6);
    container.insertAdjacentHTML('beforeend',batch.map(render).join(''));
    const remaining=items.length-container.childElementCount;
    button.hidden=remaining<=0;
    button.textContent='Vis '+Math.min(remaining,6)+' til ('+remaining+' igjen)';
    syncButtons();
    if (start && batch.length) {
      const next=container.children[start];
      next.querySelector('h3 a').focus({preventScroll:true});
      next.scrollIntoView({block:'start'});
    }
  }
  document.getElementById('buyer-edit').addEventListener('click',()=>step(1));
  form.addEventListener('input',update);
  form.addEventListener('reset',()=>setTimeout(()=>{step(1);update();},0));
  for (const btn of presets) btn.addEventListener('click',()=>{
    fields.price.value = fields.price.value===btn.dataset.budget?'':btn.dataset.budget;
    update();
  });
  document.getElementById('buyer-back').addEventListener('click',()=>step(1));
  more.addEventListener('click',()=>showNext(grid,matches.confirmed,more,card));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (steps[1].disabled) {step(2);update();return;}
    update();
    const {confirmed,uncertain}=matches;
    const sort = form.querySelector('[name=priority]:checked').parentElement.textContent.trim();
    document.getElementById('buyer-results-summary').textContent=confirmed.length ?
      modelCount(confirmed.length)+' · '+sort+' først' : 'Ingen modeller oppfyller alle kravene med kjente tall.';
    grid.replaceChildren();
    showNext(grid,confirmed,more,card);
    alt.replaceChildren();
    if (uncertain.length) {
      alt.innerHTML='<details class="buyer-missing panel"'+(!confirmed.length?' open':'')+'><summary>'+
        modelCount(uncertain.length)+' med opplysninger du må avklare</summary><div class="cards"></div>'+
        '<div class="show-more"><button type="button" class="button light"></button></div></details>';
      const button=alt.querySelector('button');
      const append=()=>showNext(alt.querySelector('.cards'),uncertain,button,item=>
        '<div class="buyer-option"><p class="buyer-note">Avklar '+esc(item.missing.map(value=>missingLabels[value]).join(', '))+'</p>'+card(item)+'</div>');
      button.addEventListener('click',append);
      append();
    }
    output.hidden=false;
    document.getElementById('buyer-results-title').focus({preventScroll:true});
    output.scrollIntoView({block:'start'});
  });
  form.querySelector('.priorities').disabled=false;
  for (const element of form.querySelectorAll('[data-buyer-script]')) element.hidden=false;
  form.querySelector('#buyer-next span').textContent='Neste';
  update();
}

function perCarValue(name,label,value,max,step='1',required=true) {
  return '<label>'+label+'<input type="number" min="0" max="'+max+'" step="'+step+'" value="'+esc(value??'')+'" data-cost-field="'+name+'"'+(required?' required':' placeholder="Uoppgitt"')+'></label>';
}

const textCost = [
  ['Total eierkostnad','total'],['Verditap','depreciation'],['Renter og gebyrer','finance'],['Strøm og drivstoff','energy'],
  ['Forsikring','insurance'],['Service, vedlikehold og dekk','service'],['Bom, parkering og annet','other'],
  ['Betales ved kjøp','cashAtPurchase'],['Ut per måned i starten','monthlyPayments'],['Ut per måned etter renteendring','monthlyPaymentsLater'],
  ['Lån per måned i første periode','loanMonthly'],['Lån per måned etter renteendring','loanLater'],['Drift per måned','monthlyRunning'],['Restgjeld ved salg','remainingDebt'],
  ['Forventet salgsverdi','resale']
];

function monthlyParts(estimate,years) {
  return [
    ['Verditap',estimate.depreciation/(12*years)],
    ['Renter og gebyrer',estimate.finance/(12*years)],
    ['Drift',estimate.monthlyRunning]
  ];
}

function monthlyBreakdown(estimate,years) {
  const parts=monthlyParts(estimate,years);
  let offset=0;
  const bar=parts.map(([,amount])=>{
    const width=estimate.monthly ? amount/estimate.monthly*100 : 0;
    const rect='<rect x="'+offset+'%" width="'+width+'%" height="100%"/>';
    offset+=width;
    return rect;
  }).join('');
  return '<svg aria-hidden="true" class="cost-bar" width="100%" height="10">'+bar+'</svg>'+
    '<dl class="ownership-payments cost-parts">'+parts.map(([label,value])=>
      '<div><dt>'+label+'</dt><dd>'+nok(value)+'</dd></div>').join('')+'</dl>';
}

function monthlyDifference(estimate,baseline,years) {
  const difference = Math.round(estimate.monthly)-Math.round(baseline.monthly);
  if (!difference) return '<p class="cost-difference">Laveste månedsanslag</p>';
  const reference = monthlyParts(baseline,years);
  const [[label,amount]] = monthlyParts(estimate,years).map(([label,value],index)=>[label,value-reference[index][1]])
    .sort((a,b)=>b[1]-a[1]);
  return `<p class="cost-difference">+${nok(difference)}/mnd. mot laveste anslag${Math.round(amount)>0?`<small>Største bidrag er ${label.toLowerCase()} (+${nok(amount)}/mnd.).</small>`:''}</p>`;
}

function bindOwnership(data,params,storedComparison,setUrl) {
  const form = document.getElementById('ownership-form');
  if (!form) return;
  const saved=ownershipDraft();
  const details=saved.inputs && typeof saved.inputs==='object' ? saved.inputs : {};
  const byId=new Map(data.cars.map(car=>[car.id,car]));
  const source=params.get('biler')?.split(',') || (storedComparison.length ? storedComparison : saved.cars || []);
  let selected=[...new Set(Array.isArray(source)?source:[])].filter(id=>byId.has(id)).slice(0,comparisonLimit);
  for (const field of form.elements) {
    if (field.name && typeof saved.settings?.[field.name]==='number') field.value=saved.settings[field.name];
  }
  const selectedBox=document.getElementById('ownership-selected');
  const picker=document.getElementById('ownership-picker');
  const search=document.getElementById('ownership-search');
  const searchStatus=document.getElementById('ownership-search-status');
  const matchesBox=document.getElementById('ownership-matches');
  const addCar=document.getElementById('ownership-add');
  const carsBox=document.getElementById('ownership-cars');
  const results=document.getElementById('ownership-results');
  const status=document.getElementById('ownership-status');
  const basis=document.getElementById('ownership-basis');
  const settingsBox=form.querySelector('.ownership-settings');
  const chargeSettings=document.getElementById('ownership-charge-settings');
  const awayPriceLabel=document.getElementById('away-price-field');
  const electricityMix=document.getElementById('ownership-electricity-mix');
  function settings() {
    return Object.fromEntries([...form.elements].filter(field=>field.name && field.type==='number').map(field=>[field.name,field.valueAsNumber]));
  }
  function persist() { return saveSettings(ownershipKey,{cars:selected,settings:settings(),inputs:details}); }
  const linkedCar = selected.length===1 && byId.get(params.get('biler'));
  if (linkedCar) {
    const additions=purchaseSelection(linkedCar,params);
    const base=marketPrice(linkedCar,data.offers);
    const price=priceWithAdditions(base.value,additions);
    if (additions.added>0 && price>0 && price<=25000000) {
      const input=details[linkedCar.id] ||= {};
      Object.assign(input,{price,offerId:'',useQuote:false,fromVariant:true,variantPriceSource:base.source});
      if (persist()) {
        const url=new URL(location.href);
        for (const name of ['utstyr','tillegg','levering']) url.searchParams.delete(name);
        setUrl(url);
      }
    }
  }
  function showMatches() {
    const query=search.value.trim();
    const matches=query ? findCars(data,{q:query,sort:'name'}).filter(car=>!selected.includes(car.id)) : [];
    searchStatus.textContent=!query ? '' : !matches.length ? 'Ingen flere biler passer søket.' :
      matches.length>6 ? 'Viser 6 av '+matches.length+' varianter. Skriv mer for å snevre inn.' : matches.length===1 ? '1 variant funnet.' : matches.length+' varianter funnet.';
    matchesBox.innerHTML=matches.slice(0,6).map(car=>'<li><button type="button" data-pick-car="'+esc(car.id)+'">'+
      (car.image?carImage(car,'thumb'):'')+'<span><strong>'+
      esc(carTitle(car))+'</strong><span>'+esc(car.trim)+'</span></span></button></li>').join('');
  }
  function setPicker(open) {
    picker.hidden=!open;
    addCar.hidden=selected.length===0 || selected.length===comparisonLimit;
    addCar.setAttribute('aria-expanded',String(open));
    addCar.textContent=open?'Lukk bilsøk':'Legg til en bil';
    search.value='';
    showMatches();
  }
  function updateSelection(open) {
    const link=new URL(location.href);
    link.searchParams.set('biler',selected.join(','));
    setUrl(link);
    persist(); mountCars(); compute(); setPicker(open);
  }
  const offersFor = car => carOffers(data,car.id).filter(offer=>offer.kind==='Rente');
  function values(car) {
    const settings=details[car.id] || {};
    const promotion=offersFor(car).find(offer=>offer.id===settings.offerId);
    const market=marketPrice(car,data.offers);
    const customPrice=Object.hasOwn(settings,promotion?'offerPrice':'price');
    const price=promotion
      ? customPrice ? settings.offerPrice : promotion.financePrice ?? market.value
      : customPrice ? settings.price : market.value;
    const quote=shortlistEntries()[car.id];
    const fromQuote=customPrice && !promotion && settings.useQuote && price===quote?.price && (!quote.until || quote.until>=today());
    const priceConfirmed=fromQuote || !customPrice && (promotion
      ? promotion.financePrice!=null && priceEvidence(promotion).verified : market.verified);
    const fromVariant = customPrice && !promotion && !fromQuote && settings.fromVariant;
    const priceNote=fromQuote ? 'Ditt skriftlige forhandlertilbud' : customPrice
      ? fromVariant ? 'Ditt prisanslag med tillegg fra bilsiden' : 'Ditt prisanslag' : promotion && promotion.financePrice!=null
      ? priceProvenance({value:price,...priceEvidence(promotion)}) : priceProvenance(market);
    return {
      ...defaultOwnershipCar(car),...settings,price,promotion,priceNote,priceConfirmed,
      priceSource:fromVariant && /^https?:\/\//i.test(settings.variantPriceSource) ? settings.variantPriceSource : '',
      campaignSetup:Object.hasOwn(settings,'campaignSetup')?settings.campaignSetup:promotion?.setup,
      campaignFee:Object.hasOwn(settings,'campaignFee')?settings.campaignFee:promotion?.monthlyFee
    };
  }
  function mountCars() {
    const notes=shortlistEntries();
    const expanded=[...carsBox.querySelectorAll('details[open]')].map(item=>item.dataset.ownershipCar);
    selectedBox.innerHTML=selected.map(id=>{
      const car=byId.get(id);
      return '<div class="ownership-selection">'+(car.image?carImage(car,'thumb',true):'')+'<div><strong>'+esc(carTitle(car))+'</strong><span>'+esc(car.trim)+
        '</span></div><button class="plain" type="button" data-remove-car="'+esc(id)+'" aria-label="Fjern '+esc(carTitle(car)+' '+car.trim)+'">Fjern</button></div>';
    }).join('');
    carsBox.innerHTML=selected.map(id=>{
      const car=byId.get(id);
      const val=values(car);
      const quote=notes[id];
      const savedPrice=quote?.price && !val.promotion && (!quote.until || quote.until>=today())
        ? '<button class="plain ownership-quote" type="button" data-use-shortlist-price="'+esc(id)+'">Bruk eget tilbud ('+nok(quote.price)+')</button>' : '';
      const offers=offersFor(car);
      const offerControl=offers.length ? '<label>Finansiering<select data-cost-offer>'+option('','Ordinært lån')+offers.map(offer=>option(offer.id,pct(offer.rate)+' i '+offer.months+' mnd.',val.promotion?.id || '')).join('')+'</select></label>' : '';
      const terms=val.promotion ? '<p class="source-meta">'+esc(pct(val.promotion.rate))+' nominell rente i '+val.promotion.months+' mnd., deretter '+esc(pct(val.promotion.afterRate))+'. Løpetid '+val.promotion.loanYears+' år. Minste egenkapital '+esc(pct(val.promotion.minDeposit))+'.</p>' : '';
      const fees=val.promotion ? '<div class="loan-fields">'+perCarValue('campaignSetup','Kampanjens etableringsgebyr (kr)',val.campaignSetup,50000,'1',false)+
        perCarValue('campaignFee','Kampanjens termingebyr (kr/mnd.)',val.campaignFee,5000,'1',false)+'</div>' : '';
      const plugIn=car.fuel==='Ladbar hybrid';
      const electricity=car.fuel==='Elbil';
      const energyLabel=electricity && car.energyUse!=null ? 'Strømforbruk (kWh/100 km, WLTP som startverdi)' : 'Strømforbruk (kWh/100 km på strøm)';
      const fuelLabel=car.fuelUse!=null && !plugIn ? 'Drivstofforbruk (l/100 km, WLTP som startverdi)' : 'Drivstofforbruk (l/100 km på drivstoff)';
      return '<details class="panel purchase-form" data-ownership-car="'+id+'"'+(expanded.includes(id)?' open':'')+'><summary>Juster '+esc(carTitle(car))+'<small>'+esc(car.trim)+'</small></summary><p class="source-meta"><a class="text-link" href="'+carHref(id)+'">Se bilens detaljer</a></p>'+offerControl+terms+fees+
        savedPrice+'<div class="loan-fields">'+perCarValue('price','Kjøpspris (kr)',val.price,25000000)+perCarValue('resalePercent','Salgsverdi (% av kjøpspris)',val.resalePercent,100)+
        perCarValue('insuranceAnnual','Forsikring (kr/år)',val.insuranceAnnual,250000)+perCarValue('serviceAnnual','Service og dekk (kr/år)',val.serviceAnnual,250000)+'</div>'+
        (plugIn ? '<p class="source-meta">Fyll inn eget forbruk i hver kjøremodus. Oppgitt blandet WLTP gir ikke separate forbrukstall for dette regnestykket.</p>'+perCarValue('powerShare','Kjøring på strøm (%)',val.powerShare,100) : '')+
        (electricity || plugIn ? perCarValue('energyUse',energyLabel,val.energyUse,120,'0.01') : '')+
        (!electricity ? perCarValue('fuelUse',fuelLabel,val.fuelUse,50,'0.01') : '')+'</details>';
    }).join('');
  }
  function compute() {
    results.hidden=!selected.length;
    basis.hidden=!selected.length;
    settingsBox.hidden=!selected.length;
    const hasPlug=selected.some(id=>['Elbil','Ladbar hybrid'].includes(byId.get(id).fuel));
    const awayShare=form.elements.chargeAwayPercent;
    const awayPrice=form.elements.awayElectricityPrice;
    chargeSettings.hidden=!hasPlug;
    form.elements.electricityPrice.disabled=!hasPlug;
    awayShare.disabled=!hasPlug;
    awayPrice.disabled=!hasPlug || !(awayShare.valueAsNumber>0);
    awayPrice.required=!awayPrice.disabled;
    awayPriceLabel.hidden=awayPrice.disabled;
    electricityMix.hidden=awayPrice.disabled || !awayShare.validity.valid || !awayPrice.validity.valid || !form.elements.electricityPrice.validity.valid;
    if (!electricityMix.hidden) {
      const share=awayShare.valueAsNumber/100;
      const average=form.elements.electricityPrice.valueAsNumber*(1-share)+awayPrice.valueAsNumber*share;
      electricityMix.textContent='Gjennomsnittlig strømpris i regnestykket er '+decimal(average)+' kr/kWh.';
    }
    if (!selected.length) {
      results.replaceChildren();
      return;
    }
    const common=settings();
    const commonValid=[...form.elements].every(field=>!field.name || field.validity.valid);
    if (!commonValid) {
      results.innerHTML='<div class="panel empty"><h2 tabindex="-1">Sjekk felles tall</h2><button class="plain" type="button" data-edit-common>Gå til feltet som må rettes</button></div>';
      return;
    }
    const notes=new Map();
    const estimates=selected.map(id=>{
      const box=carsBox.querySelector('[data-ownership-car="'+id+'"]');
      const fields=[...box.querySelectorAll('input')];
      const inputs=values(byId.get(id));
      for (const field of fields) {
        inputs[field.dataset.costField]=field.value==='' ? null : field.valueAsNumber;
      }
      if (inputs.promotion) inputs.promotion={...inputs.promotion,setup:inputs.campaignSetup,monthlyFee:inputs.campaignFee};
      const {annualKm}=common;
      for (const field of fields) {
        if (field.dataset.costField==='energyUse') field.required=annualKm>0 && inputs.powerShare>0;
        if (field.dataset.costField==='fuelUse') field.required=annualKm>0 && inputs.powerShare<100;
      }
      const valid=fields.every(field=>field.validity.valid);
      if (inputs.promotion && common.depositPercent<inputs.promotion.minDeposit) {
        notes.set(id,'Kampanjen krever minst '+pct(inputs.promotion.minDeposit)+' egenkapital.');
      } else if (inputs.promotion && common.depositPercent===100) {
        notes.set(id,'Velg ordinært lån med 100 % egenkapital for å beregne kontantkjøp.');
      }
      const estimate=valid ? ownershipCost(common,inputs) : null;
      return estimate && {...estimate,finance:estimate.interest+estimate.fees,priceNote:inputs.priceNote,priceSource:inputs.priceSource,priceConfirmed:inputs.priceConfirmed};
    });
    const hasAny=estimates.some(Boolean);
    const completeComparison=estimates.length>1 && estimates.every(estimate=>estimate && !estimate.missingFees && estimate.priceConfirmed);
    const baseline=completeComparison ? estimates.reduce((lowest,estimate)=>estimate.monthly<lowest.monthly?estimate:lowest) : null;
    const header='<tr><th scope="col">Kostnad over '+esc(decimal(common.years))+' år</th>'+selected.map(id=>'<th scope="col">'+esc(carTitle(byId.get(id)))+'<small>'+esc(byId.get(id).trim)+'</small></th>').join('')+'</tr>';
    const row = ([label,key]) => '<tr><th scope="row">'+label+'</th>'+estimates.map(item=>'<td>'+esc(nok(item?.[key]))+'</td>').join('')+'</tr>';
    const breakdownOpen=results.querySelector('.ownership-breakdown')?.open;
    const openCards=new Set([...results.querySelectorAll('.ownership-card-breakdown[open]')].map(details=>details.dataset.summaryCar));
    results.innerHTML='<div class="ownership-summary-heading"><div><h2 class="ownership-result-title" tabindex="-1">Anslått eierkostnad</h2>'+
      '<p class="ownership-period">'+decimal(common.years)+' år · '+decimal(common.annualKm)+' km per år</p></div>'+
      '<button class="button light small" data-edit-basis type="button" aria-controls="ownership-basis">Juster tall</button></div>'+
      '<div class="cards ownership-summary">'+selected.map((id,index)=>{
        const car=byId.get(id);
        const estimate=estimates[index];
        const name=esc(carTitle(car));
        const trim=esc(car.trim);
        return '<article class="panel ownership-summary-card"><h3>'+name+'</h3><small>'+trim+'</small>'+
          (estimate ? '<dl class="ownership-amounts">'+Object.entries(ownershipAmountLabels).map(([key,label])=>
            '<div><dt>'+label+'</dt><dd'+(key==='monthly'?' class="ownership-estimate"':'')+'>'+nok(estimate[key])+'</dd></div>').join('')+'</dl>'+
            '<p>'+esc(estimate.priceNote)+(estimate.priceSource ? ' · '+external(estimate.priceSource,'Kilde for grunnprisen') : '')+'</p>'+
            (estimate.missingFees?'<p class="loan-incomplete">Kampanjelånet mangler ett eller flere gebyrer.</p>':'')+
            (baseline ? monthlyDifference(estimate,baseline,common.years) : '')+
            '<details class="ownership-card-breakdown" data-summary-car="'+id+'"'+(openCards.has(id)?' open':'')+'><summary>Se regnestykket</summary>'+monthlyBreakdown(estimate,common.years)+'</details>'
            : '<strong>Mangler tall</strong><p>'+esc(notes.get(id)||'Sjekk kjøpspris, forbruk og andre tall for bilen.')+'</p>')+
          '<button class="plain ownership-edit" data-edit-car="'+id+'" type="button">'+(estimate?'Juster bilens tall':'Fyll inn tall')+
          '<span class="visually-hidden"> for '+name+' '+trim+'</span></button></article>';
      }).join('')+
      '</div>'+(estimates.length>1 && hasAny && !completeComparison ?
        '<p class="source-meta">Pris, forbruk eller gebyrer må avklares før differansen vises.</p>' : '')+
      (hasAny ? '<details class="panel ownership-breakdown"'+(breakdownOpen?' open':'')+'><summary>Se hva kostnaden består av</summary><div class="compare-scroll" data-cars="'+selected.length+'" tabindex="0" role="region" aria-label="Kostnader side om side"><table><thead>'+header+'</thead><tbody>'+textCost.map(row).join('')+'</tbody></table></div></details>' : '');
  }

  results.addEventListener('click',event=>{
    if (event.target.closest('[data-edit-basis]')) {
      form.elements.annualKm.focus();
      return;
    }
    if (event.target.closest('[data-edit-common]')) {
      const field=basis.querySelector('input:invalid') || settingsBox.querySelector('input:invalid');
      if (field && settingsBox.contains(field)) settingsBox.open=true;
      field?.focus();
      return;
    }
    const control=event.target.closest('[data-edit-car]');
    if (!control) return;
    const box=carsBox.querySelector('[data-ownership-car="'+control.dataset.editCar+'"]');
    if (!box) return;
    box.open=true;
    const field=box.querySelector('input:invalid') || box.querySelector('select,input');
    field?.focus({preventScroll:true});
    box.scrollIntoView({block:'start'});
  });
  form.addEventListener('submit',event=>event.preventDefault());
  carsBox.addEventListener('click',event=>{
    const button=event.target.closest('[data-use-shortlist-price]');
    if (!button) return;
    const quote=shortlistEntries()[button.dataset.useShortlistPrice];
    if (!quote?.price || quote.until && quote.until<today()) return;
    const price=button.closest('[data-ownership-car]').querySelector('[data-cost-field="price"]');
    const id=button.dataset.useShortlistPrice;
    details[id] ||= {};
    details[id].price=quote.price;
    details[id].useQuote=true;
    delete details[id].fromVariant;
    delete details[id].variantPriceSource;
    price.value=quote.price;
    persist(); compute();
    price.focus();
  });
  form.addEventListener('input',event=>{
    const input=event.target;
    if (input.dataset.costField) {
      const id=input.closest('[data-ownership-car]').dataset.ownershipCar;
      details[id] ||= {};
      const key = input.dataset.costField==='price' && values(byId.get(id)).promotion ? 'offerPrice' : input.dataset.costField;
      details[id][key]=input.value!=='' && input.validity.valid ? input.valueAsNumber : null;
      if (key==='price') {
        delete details[id].useQuote;
        delete details[id].fromVariant;
        delete details[id].variantPriceSource;
      }
    } else if (!input.name) return;
    persist(); compute();
  });
  form.addEventListener('change',event=>{
    if (event.target.type!=='number' && !event.target.matches('[data-cost-offer]')) return;
    const estimate=results.querySelector('.ownership-estimate');
    status.textContent=estimate ? 'Eierkostnaden er oppdatert. '+[...results.querySelectorAll('.ownership-summary-card')].map(card=>{
      const amount=card.querySelector('.ownership-estimate');
      return card.querySelector('h3').textContent+' '+(amount ? amount.textContent+' per måned' : 'mangler tall');
    }).join('. ') :
      results.querySelector('h2')?.textContent || '';
  });
  carsBox.addEventListener('change',event=>{
    if (!event.target.matches('[data-cost-offer]')) return;
    const id=event.target.closest('[data-ownership-car]').dataset.ownershipCar;
    details[id] ||= {};
    if (details[id].offerId!==event.target.value) {
      for (const key of ['offerPrice','campaignSetup','campaignFee']) delete details[id][key];
    }
    details[id].offerId=event.target.value;
    persist(); mountCars(); compute();
    carsBox.querySelector('[data-ownership-car="'+id+'"] [data-cost-offer]')?.focus();
  });
  addCar.addEventListener('click',()=>{
    const open=picker.hidden;
    setPicker(open);
    if (open) search.focus();
  });
  search.addEventListener('input',showMatches);
  search.addEventListener('keydown',event=>{
    if (event.key!=='Enter' || event.isComposing) return;
    event.preventDefault();
    matchesBox.querySelector('[data-pick-car]')?.focus();
  });
  matchesBox.addEventListener('click',event=>{
    const button=event.target.closest('[data-pick-car]');
    if (!button || selected.length>=comparisonLimit) return;
    selected.push(button.dataset.pickCar);
    updateSelection(false);
    results.querySelector('h2').focus();
  });
  selectedBox.addEventListener('click',event=>{
    const button=event.target.closest('[data-remove-car]');
    if (!button) return;
    selected=selected.filter(id=>id!==button.dataset.removeCar);
    updateSelection(!selected.length);
    (selected.length?addCar:search).focus();
  });
  mountCars(); compute(); setPicker(!selected.length);
}

export function bindPurchase(data,params,comparison,setUrl,syncButtons) {
  bindBuyer(data,syncButtons);
  bindOwnership(data,params,comparison,setUrl);
}
