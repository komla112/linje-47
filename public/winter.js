import { measure } from './core.js';

const elPrix2026 = {
  label:'NAF og Motor · El Prix vinter 2026',
  rangeDate:'2026-01-28',
  rangeWeather:'Ca. −7 °C ved start i Oslo, ned mot −32 °C langs fjellruta.',
  rangeMethod:'Bilene startet fulladet på samme rute. Testen ble avsluttet ved merkbart tap av fremdrift.',
  rangeMethodSource:'https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026',
  chargeDate:'2026-01-29',
  chargeWeather:'Ca. −10 °C ved laderen på Dal, etter start ved Otta i ca. −25 °C.',
  chargeMethod:'Forvarming ble brukt der den var tilgjengelig, fra Fåvang om lag to timer før lading.',
  chargeMethodSource:'https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-ladetest',
  resultsSource:'https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2026-bilene'
};
const elPrix2025 = {
  label:'NAF og Motor · El Prix vinter 2025',
  rangeDate:'2025-01-15',
  rangeWeather:'−6 til +8 °C langs ruta, med våt og stedvis svært glatt vei.',
  rangeMethod:'Bilene startet fulladet og ble kjørt til de ikke lenger kunne holde fartsgrensen. Distansen ble kontrollert med GPS.',
  rangeMethodSource:'https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2025-rekkevidde',
  chargeWeather:'Vintertest med oppvarmet batteri. Utetemperaturen ved selve laderen er ikke bekreftet her.',
  chargeMethod:'NAF analyserer tiden fra 10 til 80 % med forvarming der det er mulig.',
  chargeMethodSource:'https://www.naf.no/elbil/elprix-nytt/elprix-vinter-2025-ladetest',
  resultsSource:'https://www.naf.no/elbil/elprix-nytt/elbil-2025-test-familiebil'
};
const motorRange = 'https://www.motor.no/elbil/motors-store-rekkeviddetester-av-elbiler/192825';
const renaultCold = 'https://elbil.no/hvor-bra-taler-lille-renault-5-kuldegrader/';
const urbanCold = 'https://elbil.no/urban-cruiser-skuffer-pa-rekkevidde-men-kommer-seg-godt-fram/';
const suvCold = 'https://elbil.no/skoda-enyaq-toyota-bz4x-tesla-model-y-vintertest/';
const winterSuvs = {
  label:'Norsk elbilforening · Vintertest 2026',published:'2026-02-12',
  rangeWeather:'Vinterkjøring med ankomst til Sokna i −2,5 °C.',
  rangeMethod:'Rekkevidden ble anslått fra kjørt distanse og gjenværende strøm. Bilene ble ikke kjørt ned til 0 %.',
  chargeWeather:'Ca. −2 til −3 °C på Sokna. Hurtigladeren nådde 135 kW for testbilen.',
  chargeMethod:'Batteriene ble forvarmet under kjøring før måling av 10–80 %.'
};

// carId links a result only when the tested configuration matches the catalog variant.
export const winterTests = [
  {brand:'Hyundai',model:'INSTER',carId:'hyundai-inster-long-range-cross',series:elPrix2026,
    variant:'Cross · 49 kWh · forhjulstrekk',wltpKm:360,rangeKm:256,chargeMinutes:30,source:elPrix2026.resultsSource},
  {brand:'Changan',model:'Deepal S05',carId:'changan-deepal-s05-awd-aurora-plus',series:elPrix2026,
    variant:'Aurora+ · 68,8 kWh brutto · firehjulstrekk',wltpKm:445,rangeKm:293,chargeMinutes:23,source:elPrix2026.resultsSource},
  {brand:'Kia',model:'EV4',carId:'kia-ev4-exclusive-plus-long-range',series:elPrix2026,
    variant:'Exclusive Plus Long Range · 81,4 kWh brutto · forhjulstrekk',wltpKm:594,rangeKm:390,chargeMinutes:33,source:elPrix2026.resultsSource},
  {brand:'MG',model:'MGS6 EV',carId:'mg-mgs6-ev-luxury-awd',series:elPrix2026,
    variant:'Luxury Long Range · 77 kWh brutto · firehjulstrekk',wltpKm:485,rangeKm:345,chargeMinutes:34,source:elPrix2026.resultsSource},
  {brand:'Smart',model:'#5',carId:'smart-5-brabus-awd',series:elPrix2026,
    variant:'BRABUS · 100 kWh brutto · firehjulstrekk',wltpKm:540,rangeKm:null,chargeMinutes:16,source:elPrix2026.resultsSource,
    rangeNote:'Rekkeviddetesten ble avbrutt på Dombås etter 342 km. Distansen vises ikke som full testrekkevidde.',rangeSource:'https://www.motor.no/bil/derfor-ble-zeekr-7x-og-smart5-tatt-ut-av-testen/344678'},
  {brand:'Tesla',model:'Model Y',series:elPrix2026,
    variant:'Premium Long Range AWD · 19-tommers hjul',wltpKm:629,rangeKm:359,chargeMinutes:35,source:'https://www.naf.no/bilguiden/bilmodell/tesla-model-y'},
  {brand:'Škoda',model:'Elroq',series:elPrix2026,
    variant:'RS Advanced · 79 kWh netto · firehjulstrekk',wltpKm:524,rangeKm:309,chargeMinutes:25,source:elPrix2026.resultsSource,
    rangeSource:motorRange},
  {brand:'Ford',model:'Capri',series:elPrix2026,
    variant:'Premium AWD · 79 kWh netto · firehjulstrekk',wltpKm:560,rangeKm:339,chargeMinutes:24,source:elPrix2026.resultsSource},
  {brand:'Suzuki',model:'e Vitara',series:elPrix2026,
    variant:'Snowtrail · 61 kWh brutto · firehjulstrekk',wltpKm:395,rangeKm:224,chargeMinutes:45,source:'https://www.naf.no/bilguiden/bilmodell/suzuki-e-vitara?tab=test'},
  {brand:'Volvo',model:'EX90',series:elPrix2026,
    variant:'Ultra · 107 kWh netto · firehjulstrekk',wltpKm:611,rangeKm:339,chargeMinutes:39,source:elPrix2026.resultsSource},
  {brand:'Volvo',model:'ES90',series:elPrix2026,
    variant:'Ultra · 88 kWh netto · bakhjulsdrift',wltpKm:624,rangeKm:373,chargeMinutes:25,source:elPrix2026.resultsSource},
  {brand:'BYD',model:'Sealion 7',carId:'byd-sealion-7-excellence-awd',series:elPrix2025,
    variant:'Excellence AWD · 91,3 kWh netto · firehjulstrekk',wltpKm:502,rangeKm:429,chargeMinutes:31,source:elPrix2025.resultsSource},
  {brand:'BYD',model:'Tang',carId:'byd-tang-flagship-long-range-4x4',series:elPrix2025,
    variant:'Long Range 4x4 · 108,8 kWh netto · firehjulstrekk',wltpKm:530,rangeKm:479,chargeMinutes:43,source:elPrix2025.rangeMethodSource},
  {brand:'Hyundai',model:'IONIQ 5',carId:'hyundai-ioniq-5-premium-lr-awd',series:elPrix2025,
    variant:'Premium Long Range AWD · 84 kWh brutto · firehjulstrekk',wltpKm:546,rangeKm:440,chargeMinutes:20,source:elPrix2025.resultsSource},
  {brand:'Kia',model:'EV3',series:elPrix2025,
    variant:'Exclusive Plus Long Range · 81,4 kWh brutto · forhjulstrekk',wltpKm:590,rangeKm:504,chargeMinutes:31,source:elPrix2025.resultsSource,
    rangeSource:motorRange},
  {brand:'Volvo',model:'EX30',series:elPrix2025,
    variant:'Single Motor Extended Range Ultra · 64 kWh netto · bakhjulsdrift',wltpKm:472,rangeKm:368,chargeMinutes:28,source:'https://www.naf.no/bilguiden/bilmodell/volvo-ex30?tab=test'},
  {brand:'Tesla',model:'Model 3',series:elPrix2025,
    variant:'Long Range RWD · 18-tommers hjul',wltpKm:702,rangeKm:536,chargeMinutes:32,source:elPrix2025.rangeMethodSource},
  {brand:'Renault',model:'5 E-Tech',source:renaultCold,
    variant:'52 kWh · forhjulstrekk · testbil tiltenkt Danmark',wltpKm:410,rangeKm:265,estimated:true,chargeMinutes:34,chargeApproximate:true,
    series:{label:'Norsk elbilforening · Vintertest 2026',published:'2026-02-27',
      rangeWeather:'Rundt −10 °C på omtrent halve landeveisrunden. Stort sett bar vei, tidvis vått og is.',
      rangeMethod:'Rekkevidden ble anslått fra forbruket på testrunden.',
      chargeWeather:'Batteriet holdt 12 °C ved start i ladeøkten som tok ca. 34 minutter.',
      chargeMethod:'Forvarming ble forsøkt. Testerne kunne ikke bekrefte at bilen faktisk forvarmet batteriet.'}},
  {brand:'Toyota',model:'Urban Cruiser',source:urbanCold,
    variant:'Executive AWD · 61 kWh · firehjulstrekk',wltpKm:395,rangeKm:200,estimated:true,chargeMinutes:44,chargeApproximate:true,
    series:{label:'Norsk elbilforening · Vintertest 2026',published:'2026-01-15',
      rangeWeather:'Mellom −10 og −16 °C. Batteriet var −4,5 °C ved starten av testrunden.',
      rangeMethod:'Rekkevidden ble anslått fra kjøring og forbruk. Forvarming fra ladeboksen før avgang lyktes ikke.',
      chargeWeather:'−11 °C ved hurtigladeren, etter ca. 40 km kjøring med manuell batteriforvarming.',
      chargeMethod:'Det oppgitte intervallet er målt fra 10 til 80 %.'}},
  {brand:'Toyota',model:'bZ4X',source:suvCold,series:winterSuvs,
    variant:'Oppgradert bZ4X · firehjulstrekk',wltpKm:null,rangeKm:330,estimated:true,chargeMinutes:31,chargeApproximate:true,
    rangeNote:'Testbilen hadde kjørt 312 km og viste 8 % igjen ved laderen.'},
  {brand:'Škoda',model:'Enyaq',source:suvCold,series:winterSuvs,
    variant:'85x · firehjulstrekk · adaptivt understell',wltpKm:null,rangeKm:335,rangeMaxKm:340,estimated:true,chargeMinutes:30,chargeApproximate:true}
];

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
