import { catalogHighlights, escapeHtml, measure, nok, priceStatus, serviceFilterKeys, serviceIntervalLabel, servicePlanFor, servicePlans, unknownServicePlan } from './core.js';
import { winterTestFor } from './winter.js';

export const specs = [
  { key: 'fuel', label: 'Drivstoff', unit: null, type: 'string', group: 'Generelt' },
  { key: 'body', label: 'Biltype', unit: null, type: 'string', group: 'Generelt' },
  { key: 'drive', label: 'Drivhjul', unit: null, type: 'string', group: 'Generelt' },
  { key: 'seats', label: 'Seter', unit: 'seter', type: 'number', group: 'Generelt' },
  { key: 'range', label: 'Elektrisk rekkevidde (WLTP)', unit: 'km', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'battery', label: 'Batterikapasitet', unit: 'kWh', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'batteryBasis', label: 'Måling av batterikapasitet', unit: null, type: 'string', group: 'Rekkevidde og lading' },
  { key: 'charging', label: 'Maks hurtiglading (DC)', unit: 'kW', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'chargeMinutes', label: 'Oppgitt hurtigladetid 10–80 %', unit: 'min', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'acCharging', label: 'Maks hjemmelading (AC)', unit: 'kW', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'energyUse', label: 'Strømforbruk (WLTP)', unit: 'kWh/100 km', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'fuelUse', label: 'Drivstofforbruk (WLTP)', unit: 'l/100 km', type: 'number', group: 'Rekkevidde og lading' },
  { key: 'boot', label: 'Bagasjerom bak', unit: 'l', type: 'number', group: 'Plass og kapasitet' },
  { key: 'tow', label: 'Tilhengervekt med brems', unit: 'kg', type: 'number', group: 'Plass og kapasitet' },
  { key: 'lengthMm', label: 'Lengde', unit: 'mm', type: 'number', group: 'Plass og kapasitet' },
  { key: 'mirrorWidthMm', label: 'Bredde med utfelte speil', unit: 'mm', type: 'number', group: 'Plass og kapasitet' },
  { key: 'power', label: 'Motoreffekt', unit: 'hk', type: 'number', group: 'Ytelse og garanti' },
  { key: 'warrantyYears', label: 'Bilgaranti', unit: 'år', type: 'number', group: 'Ytelse og garanti' },
  { key: 'warrantyKm', label: 'Kilometergrense for bilgaranti', unit: 'km', type: 'number', group: 'Ytelse og garanti' },
  { key: 'servicePlan', label: 'Serviceplan', unit: null, type: 'string', group: 'Service' },
  { key: 'serviceMonths', label: 'Serviceintervall (tid)', unit: 'mnd.', type: 'number', group: 'Service' },
  { key: 'serviceKm', label: 'Serviceintervall (kjørelengde)', unit: 'km', type: 'number', group: 'Service' }
];

const serviceLimits = [
  ['serviceMonths','Min. måneder mellom service','mnd.',120,[12,24,36]],
  ['serviceKm','Min. kilometer mellom service','km',1000000,[15000,20000,30000]]
];

export function serviceFilterCount(values) {
  return serviceFilterKeys.filter(key=>Boolean(values[key])).length;
}

export function serviceFilterFields(values,{presetsHidden=false}={}) {
  const options = [['','Alle serviceplaner'],[servicePlans[0],'Fast intervall'],[servicePlans[1],'Etter bilens varsel'],
    [servicePlans[2],'Egne frister per oppgave'],[unknownServicePlan,unknownServicePlan]];
  return `<div class="service-filter-fields">
    <div class="service-filter-limits">${serviceLimits.map(([key,label,unit,max,presets])=>`
      <div>
        <label>${label}<input name="${key}" type="number" inputmode="numeric" min="1" max="${max}" value="${escapeHtml(values[key])}" placeholder="Valgfritt" aria-describedby="service-filter-help service-filter-error"></label>
        <div class="service-presets" role="group" aria-label="${label}"${presetsHidden?' hidden':''}>${presets.map(value=>`
          <button type="button" data-do="service-preset" data-service-field="${key}" data-service-value="${value}" aria-pressed="${Number(values[key])===value}">${measure(value,unit)}</button>`).join('')}</div>
      </div>`).join('')}</div>
    <label>Serviceplan<select name="servicePlan">${options.map(([value,label])=>`<option value="${escapeHtml(value)}"${(values.servicePlan || '')===value?' selected':''}>${label}</option>`).join('')}</select></label>
    <p class="service-filter-error" id="service-filter-error" role="status" hidden></p>
    <p class="service-filter-help" id="service-filter-help">Velger du begge grenser, må bilen oppfylle begge. Minstekrav bruker oppgitte intervaller.</p>
  </div>`;
}

export function syncServiceFilters(form,values) {
  for (const button of form.querySelectorAll('[data-service-value]')) {
    button.setAttribute('aria-pressed',String(Number(values[button.dataset.serviceField])===Number(button.dataset.serviceValue)));
  }
  const count = form.querySelector('[data-service-count]');
  if (count) {
    const active = serviceFilterCount(values);
    count.hidden = !active;
    count.textContent = active ? active+' valgt' : '';
  }
  const error = form.querySelector('#service-filter-error');
  if (!error) return;
  const invalid = serviceLimits.filter(([key])=>{
    const field = form.elements[key];
    if (!field) return false;
    field.setAttribute('aria-invalid',String(!field.validity.valid));
    return !field.validity.valid;
  });
  error.hidden = !invalid.length;
  error.textContent = invalid.map(([, ,unit,max])=>'Skriv et helt tall fra 1 til '+measure(max,unit)+'.').join(' ');
}

export function toggleServicePreset(form,button) {
  const field = form.elements[button.dataset.serviceField];
  const value = button.dataset.serviceValue;
  field.value = Number(field.value)===Number(value) ? '' : value;
}

export function servicePanel(car,source,icon) {
  const plan = servicePlanFor(car);
  const intervals = serviceLimits.flatMap(([key,,unit])=>car[key]>0
    ? [[key==='serviceMonths'?'Tid':'Kjørelengde',measure(car[key],unit)]] : []);
  const notes = [
    intervals.length===2 ? 'Service ved grensen du når først.' : '',
    car.serviceNote || (plan===unknownServicePlan ? 'Sjekk intervallet for denne varianten hos forhandleren.' : '')
  ].filter(Boolean);
  return `<section id="service" class="service-panel" aria-labelledby="service-heading">
    <header class="service-panel-heading"><span aria-hidden="true">${icon}</span><h2 id="service-heading">Serviceintervall</h2></header>
    ${intervals.length ? `<dl class="service-values">${intervals.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>` :
      `<p class="service-plan-value">${escapeHtml(plan)}</p>`}
    ${intervals.length && plan!==servicePlans[0] ? `<p class="service-plan-value">${escapeHtml(plan)}</p>` : ''}
    ${notes.map(note=>`<p class="service-note">${escapeHtml(note)}</p>`).join('')}
    ${source}
  </section>`;
}

export function serviceComparisonLabel(car) {
  const interval = serviceIntervalLabel(car);
  const plan = servicePlanFor(car);
  return (car.serviceMonths>0 || car.serviceKm>0) && plan!==servicePlans[0] ? interval+' · '+plan : interval;
}

export function catalogHighlightFor(car, key, price) {
  if (!Object.hasOwn(catalogHighlights,key)) return null;
  const test=key==='winter' || key==='charge' ? winterTestFor(car) : null;
  const exact=test?.carId===car.id;
  const electric=['Elbil','Ladbar hybrid'].includes(car.fuel);
  const winter=exact && !test.estimated && test.rangeKm!=null ? measure(test.rangeKm,'km') : null;
  const measuredCharge=exact && test.chargeMinutes!=null ? (test.chargeApproximate?'Ca. ':'')+measure(test.chargeMinutes,'min') : null;
  const values={price:price.value==null?null:nok(price.value),range:car.range==null?null:measure(car.range,'km'),
    winter,charge:measuredCharge || (car.chargeMinutes==null?null:measure(car.chargeMinutes,'min')),
    boot:car.boot==null?null:measure(car.boot,'l'),tow:car.tow==null?null:measure(car.tow,'kg'),seats:car.seats,
    service:key==='service' ? serviceIntervalLabel(car) : null};
  const missing=key==='winter' && car.fuel!=='Elbil' || ['range','charge'].includes(key) && !electric ? 'Ikke relevant'
    : key==='winter' ? exact ? (test.estimated?'Bare et anslag finnes':'Testen ble avbrutt') : test?'En annen utgave er testet':'Ingen registrert test' : 'Ikke oppgitt';
  const note=key==='charge' && values.charge ? (measuredCharge?'Målt i vintertest':'Oppgitt ladetid')
    : key==='price' ? (price.verified?price.label:priceStatus(price))
    : key==='service' && car.serviceMonths>0 && car.serviceKm>0 ? 'Det som kommer først' : '';
  return {label:catalogHighlights[key],value:values[key]??missing,note,test,exact,measuredCharge};
}
