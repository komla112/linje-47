// Public catalog projection. Variant IDs, offer IDs and revision come from v1.
const carFields = `id brand model trim price priceType priceUntil checked verified fuel body drive range boot seats tow
  charging chargeMinutes lengthMm widthMm mirrorWidthMm availability image imageSource gallery featured source specSource maker
  energyUse fuelUse equipment equipmentSource dimensionsSource chargeTimeSource deliveryContext
  servicePlan serviceMonths serviceKm serviceSource serviceNote`.split(/\s+/);
const offerFields = `id car kind price source verified checked start end financePrice minDeposit loanYears afterRate
  rate months setup monthlyFee setupFinanced`.split(/\s+/);
const pick = (item, fields) => Object.fromEntries(fields
  .filter(key => item[key] != null || key === 'price' && 'brand' in item)
  .map(key => [key, item[key]]));

export function mobileCatalog({version, updated, publishedAt, cars, offers}) {
  return {version, updated, publishedAt, cars:cars.map(car => pick(car, carFields)),
    offers:offers.map(offer => pick(offer, offerFields))};
}
