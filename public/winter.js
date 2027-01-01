import { measure } from './core.js';

import { winterTests as tests } from './winter-data.js';

export const winterTests = tests;

export function winterTestFor(car) {
  const tests=winterTests.filter(test=>test.brand===car.brand && test.model===car.model);
  return tests.find(test=>test.carId===car.id) || tests[0] || null;
}

export function winterResult(test) {
  return {
    rangeLabel: test.rangeKm == null ? 'Rekkevidde' : test.estimated ? 'Anslått rekkevidde' : 'Målt rekkevidde',
    range: test.rangeKm == null ? 'Avbrutt' : test.rangeMaxKm ? test.rangeKm+'–'+measure(test.rangeMaxKm,'km') :
      (test.estimated?'Ca. ':'')+measure(test.rangeKm,'km'),
    charge: test.chargeMinutes == null ? 'Ikke oppgitt' : (test.chargeApproximate?'Ca. ':'')+measure(test.chargeMinutes,'min')
  };
}

export function differentWinterConditions(cars) {
  const series = new Set();
  for (const car of cars) {
    const test = winterTestFor(car);
    if (test?.carId===car.id) series.add(test.series);
  }
  return series.size>1;
}
