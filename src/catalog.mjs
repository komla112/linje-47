import { specs } from '../public/specs.js';
import { servicePlans } from '../public/core.js';

export const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const bodyTypes = ['Småbil', 'Kompaktbil', 'SUV', 'Sedan', 'Stasjonsvogn', 'Flerbruksbil','Coupé','Kabriolet','Pickup', 'Personbil'];
export const fuels = ['Elbil', 'Ladbar hybrid', 'Hybrid', 'Bensin', 'Diesel'];
export const drives = ['Forhjulstrekk', 'Bakhjulsdrift', 'Firehjulstrekk','Ikke oppgitt'];
export const articleCategories = ['Kampanjer', 'Nye biler', 'Kjøpsråd', 'Marked'];
export const offerTypes = ['Rente', 'Pris', 'Utstyr'];
export const priceTypes = ['Veiledende pris', 'Oppgitt pris', 'Kampanjepris', 'Konfiguratorpris','Pris avventes'];
export const equipmentStatuses = ['standard','extra','unavailable'];

export function safeURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
    && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
const line = (value, max = 160) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const num = (value, lo = 0, hi = Number.MAX_SAFE_INTEGER) => typeof value === 'number' && Number.isFinite(value) && value >= lo && value <= hi;
const optional = (value, test) => value == null || value === '' || test(value);

export function validateCatalog(data, hasMedia) {
  const errors = [];
  const check = (value, message) => { if (!value) errors.push(message); };
  const media = value => optional(value, path => /^\/media\/[a-z0-9-]+\.(?:webp|png|jpe?g|avif)$/.test(path) && hasMedia(path));
  if (!data || typeof data !== 'object' || data.version !== 1 || !validDate(data.updated)) return ['Ugyldig format eller oppdateringsdato.'];
  for (const collection of ['cars','offers','articles']) {
    if (!Array.isArray(data[collection])) return [collection + ' må være en liste.'];
    const ids = new Set();
    for (const item of data[collection]) {
      if (!item || typeof item !== 'object') { errors.push(collection + ' har en ugyldig post.'); continue; }
      check(typeof item.id === 'string' && idPattern.test(item.id) && item.id.length <= 110, collection + ' har en ugyldig adresse.');
      check(!ids.has(item.id), 'Duplikat av ' + item.id);
      ids.add(item.id);
    }
  }
  if (errors.length) return errors;
  const cars = new Set(data.cars.map(car => car.id));
  const priceOffers = new Map();
  for (const car of data.cars) {
    const say = (ok, msg) => check(ok, car.id + ' · ' + msg);
    say([car.brand,car.model,car.trim].every(item => line(item)), 'fyll ut merke, modell og variant.');
    say(typeof car.verified === 'boolean' && ['Oppført for salg','Lagerbil','Avklar med forhandler','Kommende'].includes(car.availability), 'velg salgsstatus og kildekontroll.');
    const pending = car.priceType === 'Pris avventes';
    say(pending ? car.price === null && !car.verified && !car.priceUntil && ['Kommende','Avklar med forhandler'].includes(car.availability)
      : priceTypes.includes(car.priceType) && num(car.price, 1, 25000000), 'fyll ut pris og pristype. Pris avventes krever tom pris og kommende eller uavklart salgsstatus.');
    say(validDate(car.checked) && optional(car.priceUntil, validDate) && (car.priceType !== 'Kampanjepris' || validDate(car.priceUntil)), 'fyll ut kontrolldato og sluttdato for kampanjepris.');
    say(fuels.includes(car.fuel) && bodyTypes.includes(car.body) && drives.includes(car.drive), 'velg drivstoff, biltype og drivhjul.');
    for (const key of [...specs.filter(spec => spec.type === 'number').map(spec => spec.key), 'featured']) say(optional(car[key], value => num(value, ['tow','charging','acCharging'].includes(key) ? 0 : 0.01, key === 'seats' ? 12 : key === 'serviceMonths' ? 120 : ['warrantyKm','serviceKm'].includes(key) ? 1000000 : 10000)), 'ugyldig tall for ' + key + '.');
    say(safeURL(car.source) && safeURL(car.maker) && optional(car.specSource,safeURL) && optional(car.serviceSource,safeURL), 'oppgi kildelenke og merkelenke med HTTPS.');
    say(optional(car.dimensionsSource,safeURL) && ([car.lengthMm,car.mirrorWidthMm].every(value=>value==null) || safeURL(car.dimensionsSource)), 'bilens mål krever en kildelenke med HTTPS.');
    say(optional(car.chargeTimeSource,value=>safeURL(value) && car.chargeMinutes!=null), 'kilde for oppgitt ladetid krever ladetid og en kildelenke med HTTPS.');
    say(optional(car.batteryBasis,value => ['Netto','Brutto','Ikke spesifisert'].includes(value)), 'velg grunnlag for batterimåling.');
    say(optional(car.servicePlan,value=>servicePlans.includes(value)), 'velg serviceplan.');
    say(media(car.image) && optional(car.imageSource, safeURL), 'velg et bilde som finnes i mediebiblioteket, og bruk HTTPS i bildekilden.');
    if (car.gallery != null) {
      const {pictured,note,photos} = car.gallery;
      say(line(pictured) && optional(note,text=>line(text,260)) &&
        Array.isArray(photos) && photos.length>0 && photos.length<=12 &&
        photos.every(photo=>photo && typeof photo.image==='string' && photo.image && media(photo.image) &&
          line(photo.subject,80) && line(photo.credit) && safeURL(photo.source) &&
          line(photo.license,80) && safeURL(photo.licenseUrl) && optional(photo.changes,line)) &&
        new Set(photos.map(photo=>photo.image)).size===photos.length,
      'galleribilder krever motiv, fotograf, bildekilde og lisens.');
    }
    say(optional(car.note, value => line(value, 2000)), 'merknaden er for lang.');
    say(optional(car.serviceNote,value=>line(value,400)), 'servicemerknaden er for lang.');
    say(optional(car.summary, value => line(value, 400)), 'modellomtalen er for lang.');
    say(optional(car.deliveryContext, value => line(value, 240)), 'leveringsopplysningen er for lang.');
    say(optional(car.equipmentSource,safeURL) && optional(car.equipmentChecked,validDate), 'oppgi gyldig utstyrskilde og kontrolldato.');
    if (car.equipment != null) {
      const ids = new Set();
      say(safeURL(car.equipmentSource) && validDate(car.equipmentChecked), 'utstyrsdata krever kilde og kontrolldato.');
      say(Array.isArray(car.equipment) && car.equipment.length > 0 && car.equipment.length <= 70 && car.equipment.every(item => {
        if (!item || !line(item.id,80) || !idPattern.test(item.id) || ids.has(item.id)) return false;
        ids.add(item.id);
        return line(item.label) && equipmentStatuses.includes(item.status) && optional(item.detail,value=>line(value,300))
          && (item.price==null || item.status==='extra' && Number.isInteger(item.price) && num(item.price,0,1000000));
      }), 'ugyldig eller duplisert utstyr.');
    }
  }
  for (const offer of data.offers) {
    const say = (ok,msg) => check(ok, offer.id + ' · ' + msg);
    say(cars.has(offer.car) && offerTypes.includes(offer.kind), 'velg bil og kampanjetype.');
    say(line(offer.title) && line(offer.terms, 2000) && safeURL(offer.source), 'oppgi tittel, vilkår og HTTPS-kilde.');
    say(optional(offer.verified,value=>typeof value==='boolean'), 'velg om kampanjen er sjekket hos bilmerket.');
    say(optional(offer.archived,value=>typeof value==='boolean'), 'velg om kampanjen er arkivert.');
    say([offer.checked,offer.start,offer.end].every(validDate) && offer.start <= offer.end, 'oppgi gyldig start, slutt og kontrolldato.');
    if (offer.kind === 'Pris') {
      say(num(offer.price,1,25000000), 'fyll ut kampanjepris.');
      if (!offer.archived) {
        const previous = priceOffers.get(offer.car) || [];
        say(previous.every(item => item.end < offer.start || offer.end < item.start), 'to priskampanjer på samme bil overlapper.');
        priceOffers.set(offer.car, [...previous, offer]);
      }
    }
    if (offer.kind === 'Rente') {
      say(num(offer.rate,0,40) && num(offer.afterRate,0,40) && num(offer.effective,0,80) && Number.isInteger(offer.months) && num(offer.months,1,120), 'fyll ut nominell, effektiv og etterfølgende rente, samt antall måneder.');
      say(num(offer.loanYears,1,15) && num(offer.minDeposit,0,100) && optional(offer.financePrice, value => num(value,1,25000000)), 'fyll ut lånets løpetid og minste egenkapital.');
      say(optional(offer.setup, value => num(value,0,50000)) && optional(offer.monthlyFee, value => num(value,0,5000)) && optional(offer.setupFinanced, value => typeof value === 'boolean'), 'oppgi gyldige gebyrer.');
    }
  }
  for (const article of data.articles) {
    const say = (ok,msg) => check(ok, article.id + ' · ' + msg);
    say(line(article.title) && line(article.summary, 450) && articleCategories.includes(article.category), 'fyll ut tittel, ingress og kategori.');
    say(validDate(article.date) && typeof article.published === 'boolean', 'oppgi dato og publiseringsstatus.');
    say(media(article.image) && optional(article.imageSource,safeURL), 'bilde eller bildekilde er ugyldig.');
    say(Array.isArray(article.body) && article.body.length > 0 && article.body.every(item => line(item, 3500)), 'legg til minst ett avsnitt.');
    say(Array.isArray(article.sources) && article.sources.every(item => item && line(item.label) && safeURL(item.url)), 'kilder må ha navn og HTTPS-lenke.');
    say(!article.published || article.sources?.length > 0, 'legg til minst én kilde før publisering.');
    say(Array.isArray(article.related) && article.related.every(id => cars.has(id)), 'velg eksisterende bilvarianter.');
  }
  return errors;
}
