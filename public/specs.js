import { catalogHighlights, measure, nok, priceStatus } from './core.js';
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
  { key: 'power', label: 'Motoreffekt', unit: 'hk', type: 'number', group: 'Ytelse, garanti og service' },
  { key: 'warrantyYears', label: 'Bilgaranti', unit: 'år', type: 'number', group: 'Ytelse, garanti og service' },
  { key: 'warrantyKm', label: 'Kilometergrense for bilgaranti', unit: 'km', type: 'number', group: 'Ytelse, garanti og service' },
  { key: 'servicePlan', label: 'Serviceplan', unit: null, type: 'string', group: 'Ytelse, garanti og service' },
  { key: 'serviceMonths', label: 'Serviceintervall (tid)', unit: 'mnd.', type: 'number', group: 'Ytelse, garanti og service' },
  { key: 'serviceKm', label: 'Serviceintervall (kjørelengde)', unit: 'km', type: 'number', group: 'Ytelse, garanti og service' }
];

export function catalogHighlightFor(car, key, price) {
  if (!Object.hasOwn(catalogHighlights,key)) return null;
  const test=key==='winter' || key==='charge' ? winterTestFor(car) : null;
  const exact=test?.carId===car.id;
  const electric=['Elbil','Ladbar hybrid'].includes(car.fuel);
  const winter=exact && !test.estimated && test.rangeKm!=null ? measure(test.rangeKm,'km') : null;
  const measuredCharge=exact && test.chargeMinutes!=null ? (test.chargeApproximate?'Ca. ':'')+measure(test.chargeMinutes,'min') : null;
  const values={price:price.value==null?null:nok(price.value),range:car.range==null?null:measure(car.range,'km'),
    winter,charge:measuredCharge || (car.chargeMinutes==null?null:measure(car.chargeMinutes,'min')),
    boot:car.boot==null?null:measure(car.boot,'l'),tow:car.tow==null?null:measure(car.tow,'kg'),seats:car.seats};
  const missing=key==='winter' && car.fuel!=='Elbil' || ['range','charge'].includes(key) && !electric ? 'Ikke relevant'
    : key==='winter' ? exact ? (test.estimated?'Bare et anslag finnes':'Testen ble avbrutt') : test?'En annen utgave er testet':'Ingen registrert test' : 'Ikke oppgitt';
  const note=key==='charge' && values.charge ? (measuredCharge?'Målt i vintertest':'Oppgitt ladetid')
    : key==='price' ? (price.verified?price.label:priceStatus(price)) : '';
  return {label:catalogHighlights[key],value:values[key]??missing,note,test,exact,measuredCharge};
}
