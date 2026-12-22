import { carHref, carOffers, carTitle, comparisonLimit, findCars, marketPrice, nok, decimal, pct, priceStatus } from './core.js';
import { carCard, esc, option } from './view.js';
import { buyerCatalogLink, buyerCriteria, buyerMatches, ownershipCost } from './purchase.js';

function loadSettings(key) {
  try { return JSON.parse(localStorage.getItem('bilguide:'+key)) || {}; }
  catch { return {}; }
}

function saveSettings(key,value) {
  try { localStorage.setItem('bilguide:'+key,JSON.stringify(value)); }
  catch { /* The form remains usable without saved preferences. */ }
}

const missingLabels = {price:'pris',range:'rekkevidde',seats:'antall seter',boot:'bagasjerom',tow:'tilhengervekt',availability:'tilgjengelighet'};

function bindBuyer(data,syncButtons) {
  const form = document.getElementById('buyer-form');
  if (!form) return;
  const key='buyer-v1';
  const saved=buyerCriteria(loadSettings(key));
  for (const field of form.elements) {
    if (field.type==='checkbox') field.checked=!!saved[field.name];
    else if (field.name && saved[field.name]!=null) field.value=saved[field.name];
  }
  const group = number=>form.querySelector('[data-buyer-step="'+number+'"]');
  function values() {
    const input = Object.fromEntries([...form.elements].filter(field=>field.name).map(field=>[field.name,field.type==='checkbox' ? field.checked : field.value]));
    return buyerCriteria(input);
  }
  function step(number) {
    for (let index=1;index<=2;index++) group(index).hidden=group(index).disabled=index!==number;
    document.getElementById('buyer-progress').textContent='Trinn '+number+' av 2';
    group(number).querySelector('input,select').focus({preventScroll:true});
  }
  document.getElementById('buyer-edit').addEventListener('click',()=>{
    step(1);
    form.scrollIntoView({block:'start'});
  });
  form.addEventListener('change',()=>saveSettings(key,values()));
  document.getElementById('buyer-next').addEventListener('click',()=>{if(form.reportValidity()) step(2);});
  document.getElementById('buyer-back').addEventListener('click',()=>step(1));
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (group(2).disabled) {step(2); return;}
    const needs=values();
    saveSettings(key,needs);
    const {confirmed,uncertain}=buyerMatches(data,needs);
    const output=document.getElementById('buyer-results');
    const title=document.getElementById('buyer-results-title');
    const summary=document.getElementById('buyer-results-summary');
    const grid=document.getElementById('buyer-confirmed');
    const alt=document.getElementById('buyer-uncertain');
    document.getElementById('buyer-more').href=buyerCatalogLink(needs);
    summary.textContent=confirmed.length ? 'Viser '+Math.min(confirmed.length,6)+' av '+confirmed.length+' modeller som passer ut fra de oppgitte tallene.'
      : 'Vi fant ingen varianter der alle kravene kunne bekreftes.';
    grid.innerHTML=confirmed.length ? confirmed.slice(0,6).map(({car})=>carCard(car,data)).join('') :
      '<p class="panel empty">Gå tilbake og juster kravene hvis du har rom for det.</p>';
    alt.innerHTML=uncertain.length ? '<details class="buyer-missing panel"><summary>'+uncertain.length+' modeller med opplysninger du må avklare</summary><div class="cards">'+
      uncertain.slice(0,6).map(({car,missing})=>'<div class="buyer-option"><p class="buyer-note">Avklar '+esc(missing.map(value=>missingLabels[value]).join(', '))+'</p>'+carCard(car,data)+'</div>').join('')+'</div></details>' : '';
    output.hidden=false;
    syncButtons();
    title.focus({preventScroll:true});
    output.scrollIntoView({block:'start'});
  });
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

function bindOwnership(data,params,storedComparison,setUrl) {
  const form = document.getElementById('ownership-form');
  if (!form) return;
  const key='ownership-v1';
  const saved=loadSettings(key);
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
  function settings() {
    return Object.fromEntries([...form.elements].filter(field=>field.name && field.type==='number').map(field=>[field.name,field.valueAsNumber]));
  }
  function persist() { saveSettings(key,{cars:selected,settings:settings(),inputs:details}); }
  function showMatches() {
    const query=search.value.trim();
    const matches=query ? findCars(data,{q:query,sort:'name'}).filter(car=>!selected.includes(car.id)) : [];
    searchStatus.textContent=!query ? '' : !matches.length ? 'Ingen flere biler passer søket.' :
      matches.length>6 ? 'Viser 6 av '+matches.length+' varianter. Skriv mer for å snevre inn.' : matches.length===1 ? '1 variant funnet.' : matches.length+' varianter funnet.';
    matchesBox.innerHTML=matches.slice(0,6).map(car=>'<li><button type="button" data-pick-car="'+esc(car.id)+'"><strong>'+
      esc(carTitle(car))+'</strong><span>'+esc(car.trim)+'</span></button></li>').join('');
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
    const electricity=car.fuel==='Elbil';
    const plugIn=car.fuel==='Ladbar hybrid';
    const settings=details[car.id] || {};
    const promotion=offersFor(car).find(offer=>offer.id===settings.offerId);
    const market=marketPrice(car,data.offers);
    const customPrice=Object.hasOwn(settings,promotion?'offerPrice':'price');
    const price=promotion
      ? customPrice ? settings.offerPrice : promotion.financePrice ?? market.value
      : customPrice ? settings.price : market.value;
    const priceNote=customPrice ? 'Ditt prisanslag' : promotion && promotion.financePrice!=null
      ? promotion.verified?'Pris fra kampanjen':'Kampanjeprisen må bekreftes' : priceStatus(market);
    return {
      resalePercent:50,insuranceAnnual:10000,serviceAnnual:5000,
      powerShare:electricity?100:plugIn?50:0,
      energyUse:electricity?car.energyUse:plugIn?null:0,
      fuelUse:electricity?0:plugIn?null:car.fuelUse,...settings,price,promotion,priceNote,
      campaignSetup:Object.hasOwn(settings,'campaignSetup')?settings.campaignSetup:promotion?.setup,
      campaignFee:Object.hasOwn(settings,'campaignFee')?settings.campaignFee:promotion?.monthlyFee
    };
  }
  function mountCars() {
    const expanded=[...carsBox.querySelectorAll('details[open]')].map(item=>item.dataset.ownershipCar);
    selectedBox.innerHTML=selected.map(id=>{
      const car=byId.get(id);
      return '<div class="ownership-selection"><div><strong>'+esc(carTitle(car))+'</strong><span>'+esc(car.trim)+
        '</span></div><button class="plain" type="button" data-remove-car="'+esc(id)+'" aria-label="Fjern '+esc(carTitle(car)+' '+car.trim)+'">Fjern</button></div>';
    }).join('');
    carsBox.innerHTML=selected.map(id=>{
      const car=byId.get(id);
      const val=values(car);
      const offers=offersFor(car);
      const offerControl=offers.length ? '<label>Finansiering<select data-cost-offer>'+option('','Ordinært lån')+offers.map(offer=>option(offer.id,pct(offer.rate)+' i '+offer.months+' mnd.',val.promotion?.id || '')).join('')+'</select></label>' : '';
      const terms=val.promotion ? '<p class="source-meta">'+esc(pct(val.promotion.rate))+' nominell rente i '+val.promotion.months+' mnd., deretter '+esc(pct(val.promotion.afterRate))+'. Løpetid '+val.promotion.loanYears+' år. Minste egenkapital '+esc(pct(val.promotion.minDeposit))+'.</p>' : '';
      const fees=val.promotion ? '<div class="loan-fields">'+perCarValue('campaignSetup','Kampanjens etableringsgebyr (kr)',val.campaignSetup,50000,'1',false)+
        perCarValue('campaignFee','Kampanjens termingebyr (kr/mnd.)',val.campaignFee,5000,'1',false)+'</div>' : '';
      const plugIn=car.fuel==='Ladbar hybrid';
      const electricity=car.fuel==='Elbil';
      const energyLabel=electricity && car.energyUse!=null ? 'Strømforbruk (kWh/100 km, WLTP som startverdi)' : 'Strømforbruk (kWh/100 km på strøm)';
      const fuelLabel=car.fuelUse!=null && !plugIn ? 'Drivstofforbruk (l/100 km, WLTP som startverdi)' : 'Drivstofforbruk (l/100 km på drivstoff)';
      return '<details class="panel purchase-form" data-ownership-car="'+id+'"'+(expanded.includes(id)?' open':'')+'><summary>Juster '+esc(carTitle(car))+'</summary><p class="source-meta"><a class="text-link" href="'+carHref(id)+'">'+esc(car.trim)+'</a></p>'+offerControl+terms+fees+
        '<div class="loan-fields">'+perCarValue('price','Kjøpspris (kr)',val.price,25000000)+perCarValue('resalePercent','Salgsverdi (% av kjøpspris)',val.resalePercent,100)+
        perCarValue('insuranceAnnual','Forsikring (kr/år)',val.insuranceAnnual,250000)+perCarValue('serviceAnnual','Service og dekk (kr/år)',val.serviceAnnual,250000)+'</div>'+
        (plugIn ? '<p class="source-meta">Fyll inn eget forbruk i hver kjøremodus. Oppgitt blandet WLTP gir ikke separate forbrukstall for dette regnestykket.</p>'+perCarValue('powerShare','Kjøring på strøm (%)',val.powerShare,100) : '')+
        (electricity || plugIn ? perCarValue('energyUse',energyLabel,val.energyUse,120,'0.01') : '')+
        (!electricity ? perCarValue('fuelUse',fuelLabel,val.fuelUse,50,'0.01') : '')+'</details>';
    }).join('');
  }
  function compute() {
    if (!selected.length) {
      results.innerHTML='<div class="panel empty"><h2>Velg en bil</h2><p>Se eierkostnaden for én bil, eller legg til flere for å sammenligne.</p></div>';
      return;
    }
    const common=settings();
    const commonValid=[...form.elements].every(field=>!field.name || field.validity.valid);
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
      const valid=commonValid && fields.every(field=>field.validity.valid);
      if (inputs.promotion && common.depositPercent<inputs.promotion.minDeposit) {
        notes.set(id,'Kampanjen krever minst '+pct(inputs.promotion.minDeposit)+' egenkapital.');
      } else if (inputs.promotion && common.depositPercent===100) {
        notes.set(id,'Velg ordinært lån med 100 % egenkapital for å beregne kontantkjøp.');
      }
      const estimate=valid ? ownershipCost(common,inputs) : null;
      return estimate && {...estimate,finance:estimate.interest+estimate.fees,priceNote:inputs.priceNote};
    });
    const hasAny=estimates.some(Boolean);
    const header='<tr><th scope="col">Kostnad over '+esc(decimal(common.years))+' år</th>'+selected.map(id=>'<th scope="col">'+esc(carTitle(byId.get(id)))+'<small>'+esc(byId.get(id).trim)+'</small></th>').join('')+'</tr>';
    const row = ([label,key]) => '<tr><th scope="row">'+label+'</th>'+estimates.map(item=>'<td>'+esc(nok(item?.[key]))+'</td>').join('')+'</tr>';
    const breakdownOpen=results.querySelector('.ownership-breakdown')?.open;
    results.innerHTML='<h2 class="ownership-result-title" tabindex="-1">Anslått eierkostnad per måned</h2><div class="cards ownership-summary">'+
      selected.map((id,index)=>'<article class="panel ownership-summary-card"><h3>'+esc(carTitle(byId.get(id)))+'</h3><strong>'+
        (estimates[index]?esc(nok(estimates[index].monthly)):'Mangler tall')+'</strong><p>'+
        (estimates[index]?'per måned i gjennomsnitt · '+esc(estimates[index].priceNote):esc(notes.get(id)||'Fyll inn gyldig kjøpspris og forbruk for denne bilen.'))+'</p>'+
        (estimates[index]?'<dl class="ownership-payments"><div><dt>Ut per måned i starten</dt><dd>'+nok(estimates[index].monthlyPayments)+'</dd></div><div><dt>Betales ved kjøp</dt><dd>'+nok(estimates[index].cashAtPurchase)+'</dd></div></dl>':'')+
        (estimates[index]?.missingFees?'<p class="loan-incomplete">Kampanjelånet mangler ett eller flere gebyrer.</p>':'')+
        '<button class="plain ownership-edit" data-edit-car="'+id+'" type="button">'+(estimates[index]?'Juster bilens tall':'Fyll inn tall')+'</button></article>').join('')+
      '</div>'+(hasAny ? '<details class="panel ownership-breakdown"'+(breakdownOpen?' open':'')+'><summary>Se hva kostnaden består av</summary><div class="compare-scroll" data-cars="'+selected.length+'" tabindex="0" role="region" aria-label="Kostnader side om side"><table><thead>'+header+'</thead><tbody>'+textCost.map(row).join('')+'</tbody></table></div></details>' : '');
  }

  results.addEventListener('click',event=>{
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
  form.addEventListener('input',event=>{
    const input=event.target;
    if (input.dataset.costField) {
      const id=input.closest('[data-ownership-car]').dataset.ownershipCar;
      details[id] ||= {};
      const key = input.dataset.costField==='price' && values(byId.get(id)).promotion ? 'offerPrice' : input.dataset.costField;
      details[id][key]=input.value!=='' && input.validity.valid ? input.valueAsNumber : null;
    } else if (!input.name) return;
    persist(); compute();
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
