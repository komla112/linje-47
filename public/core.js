export const carsPath = '/biler/';
export const comparisonLimit = 3;
export const pageSize = 12;
export const nok = value => value == null ? '–' : new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 0 }).format(value) + ' kr';
export const decimal = value => value == null ? '–' : new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 2 }).format(value);
export const pct = value => value == null ? '–' : decimal(value) + ' %';
export const measure = (value, unit) => value == null ? '–' : decimal(value) + ' ' + unit;
export const dateLabel = value => new Intl.DateTimeFormat('nb-NO', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(value + 'T12:00:00Z'));
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Oslo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const carTitle = car => car.model.toLowerCase().startsWith(car.brand.toLowerCase()) || car.model === 'S5 EV' ? car.model.replace(/^S5 EV$/, 'MGS5 EV') : car.brand + ' ' + car.model;
export const carHref = id => carsPath + id + '/';
export const articleHref = id => '/nyheter/' + id + '/';
export const isActive = (offer, date = today()) => offer.archived!==true && offer.start<=date && date<=offer.end;
export const carOffers = (data, id, date) => data.offers.filter(offer => offer.car === id && isActive(offer, date));
export const normalize = value => String(value).toLowerCase().normalize('NFKD').replace(/\p{Diacritic}/gu, '').replaceAll('ø','o').replaceAll('æ','ae');
export const searchKey = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu,'');
export const unique = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'nb'));

export function marketPrice(car, offers, date = today()) {
  const offer = offers.find(item => item.car === car.id && item.kind === 'Pris' && isActive(item, date));
  if (offer) return { value: offer.price, label: 'Kampanjepris', checked: offer.checked, source: offer.source, verified: offer.verified===true };
  if (car.priceUntil && car.priceUntil < date) return { value: null, label: 'Ny pris avventes', checked: car.checked, source: car.source, verified: false };
  return { value: car.price, label: car.priceType, checked: car.checked, source: car.source, verified: car.verified===true };
}

export const priceStatus = price => price.value==null ? 'Ny pris avventes' : price.verified
  ? 'Sjekket hos bilmerket' : 'Pris må bekreftes';

export function catalogReview(data,date=today()) {
  const dateOffset = days => new Date(Date.parse(date)+days*86400000).toISOString().slice(0,10);
  const olderThan=dateOffset(-30);
  const endingSoon=dateOffset(21);
  const liveOffers=data.offers.filter(offer=>isActive(offer,date));
  const expired=car=>car.priceUntil && car.priceUntil<date;
  const cars=data.cars.filter(car=>!car.verified || car.checked<olderThan || expired(car));
  const offers=liveOffers.filter(offer=>!offer.verified || offer.checked<olderThan || offer.end<=endingSoon);
  return {cars,offers,liveOffers};
}

export function catalogFilters(values) {
  return Object.fromEntries(Object.entries(values).filter(([key,value])=>{
    if (['price','range','tow','boot','seats'].includes(key)) return /^\d{1,8}$/.test(value) && Number(value)>0;
    return ['q','brand','body','fuel','drive','availability','offer','rate','saved','verified','sort','show'].includes(key) && typeof value==='string' && value.length<=160 && value!=='';
  }));
}

export function findCars(data, filters, fav = [], date = today()) {
  const query = normalize(filters.q || '').trim().split(/[\s/]+/).map(searchKey).filter(Boolean).map(term=>term==='vw' ? 'volkswagen' : term);
  const joinedQuery = query.join('');
  const active = data.offers.filter(offer => isActive(offer, date));
  const hasOffer = new Set(active.map(offer => offer.car));
  const hasRate = new Set(active.filter(offer => offer.kind === 'Rente').map(offer => offer.car));
  const priced = data.cars.map(car => {
    const {value:price,verified} = marketPrice(car,active,date);
    return {car,price,verified};
  });
  const max = filters.price ? Number(filters.price) : Infinity;
  const minRange = Number(filters.range || 0);
  const minTow = Number(filters.tow || 0);
  const minSeats = Number(filters.seats || 0);
  const minBoot = Number(filters.boot || 0);
  const result = priced.filter(({car,price,verified}) => {
    const haystack = [carTitle(car), car.brand, car.trim, car.body, car.fuel, car.drive].map(searchKey);
    return (haystack.some(value => value.includes(joinedQuery)) || query.every(term => haystack.some(value => value.includes(term))))
      && (!filters.brand || car.brand === filters.brand)
      && (!filters.body || car.body === filters.body)
      && (!filters.fuel || car.fuel === filters.fuel)
      && (!filters.drive || car.drive === filters.drive)
      && (max === Infinity || price != null && price <= max)
      && (!minRange || car.range != null && car.range >= minRange)
      && (!minSeats || car.seats >= minSeats)
      && (!minTow || car.tow >= minTow)
      && (!minBoot || car.boot >= minBoot)
      && (!filters.offer || hasOffer.has(car.id))
      && (!filters.rate || hasRate.has(car.id))
      && (!filters.verified || verified)
      && (!filters.availability || car.availability === filters.availability)
      && (!filters.saved || fav.includes(car.id));
  });
  const ascendingPrice = (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity);
  const sort = {
    price: ascendingPrice,
    'price-desc': (a,b) => (b.price ?? -1) - (a.price ?? -1),
    range: (a,b) => (b.car.range ?? -1) - (a.car.range ?? -1),
    name: (a,b) => carTitle(a.car).localeCompare(carTitle(b.car), 'nb'),
    featured: (a,b) => (a.car.featured ?? Infinity) - (b.car.featured ?? Infinity) || (Number(b.verified) - Number(a.verified)) || ascendingPrice(a,b)
  };
  result.sort((a,b) => sort[filters.sort in sort && Object.hasOwn(sort, filters.sort) ? filters.sort : 'featured'](a,b) || a.car.id.localeCompare(b.car.id));
  return result.map(({car}) => car);
}

export function listResults(data, filters, favorites = [], date = today()) {
  const variants = findCars(data,filters,favorites,date);
  const models = new Map();
  for (const car of variants) {
    const key = car.brand+' '+car.model;
    if (!models.has(key)) models.set(key,car);
  }
  const byModel = filters.show==='models' || !filters.show && !filters.saved && !filters.rate && !filters.offer;
  return {cars:byModel?[...models.values()]:variants,variantCount:variants.length,modelCount:models.size,byModel};
}

function monthlyPayment(balance, annualRate, months) {
  if (!balance || !months) return 0;
  const rate = annualRate / 1200;
  return rate === 0 ? balance / months : balance * rate / -Math.expm1(-months * Math.log1p(rate));
}

export function loan({ price, deposit, years, rate, introRate = null, introMonths = 0, setup = 0, monthlyFee = 0, setupFinanced = false }) {
  const values = [price, deposit, years, rate, introMonths, setup, monthlyFee, introRate ?? 0];
  if (values.some(v => !Number.isFinite(v) || v < 0) || deposit > price || !Number.isInteger(years * 12) || years <= 0 || !Number.isInteger(introMonths)) return null;
  if (price === deposit) return { phases: [], principal: 0, expense: 0, total: price, regular: 0 };
  const principal = price - deposit + (setupFinanced ? setup : 0);
  const months = years * 12;
  const firstMonths = introRate == null ? 0 : Math.min(months, introMonths);
  const regular = monthlyPayment(principal, rate, months) + monthlyFee;
  let balance = principal;
  let paid = setupFinanced ? 0 : setup;
  const phases = [];
  if (firstMonths > 0) {
    const interest = introRate / 1200;
    const amount = monthlyPayment(balance, introRate, months);
    for (let i = 0; i < firstMonths; i++) balance = Math.max(0, balance * (1 + interest) - amount);
    paid += (amount + monthlyFee) * firstMonths;
    phases.push({ months: firstMonths, rate: introRate, amount: amount + monthlyFee });
  }
  if (months > firstMonths) {
    const amount = monthlyPayment(balance, rate, months - firstMonths) + monthlyFee;
    paid += amount * (months - firstMonths);
    phases.push({ months: months - firstMonths, rate, amount });
  }
  return { phases, principal, expense: Math.max(0,paid - (price - deposit)), total: deposit + paid, regular };
}
