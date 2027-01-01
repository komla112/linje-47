import { carHref, carTitle, comparisonLimit } from './core.js';
import { defaultCostSettings } from './purchase.js';
import { breadcrumb, esc, icon, option } from './view.js';

const numericField = (name,label,value,min,max,step='1') => `<label>${label}<input name="${name}" type="number" min="${min}" max="${max}" value="${value}" step="${step}" inputmode="${step==='1'?'numeric':'decimal'}" required></label>`;

export function buyerPage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Bilvelger'])}<h1>Hvilken bil passer deg?</h1><p>Velg det som er viktig for deg. La resten stå åpent.</p></section>
  <section class="wrap section snug purchase-layout"><form id="buyer-form" class="panel purchase-form" action="/biler/" method="get">
  <div class="step-heading"><p class="form-progress" id="buyer-progress" aria-live="polite" data-buyer-script hidden>Trinn 1 av 2</p><button class="plain" type="reset">Nullstill</button></div>
  <div class="step-track" aria-hidden="true" data-buyer-script hidden></div>
  <fieldset data-buyer-step="1" tabindex="-1"><legend>Hva kan bilen koste?</legend><div class="loan-fields">
  <label>Makspris (kr)<input type="number" name="price" min="1" max="25000000" step="1" placeholder="F.eks. 350 000" inputmode="numeric"></label>
  <label>Drivstoff<select name="fuel">${['','Elbil','Ladbar hybrid','Hybrid','Bensin','Diesel'].map(value=>option(value,value||'Alle drivstoff')).join('')}</select></label>
  </div>
  <div class="budget-presets" role="group" aria-label="Velg makspris" data-buyer-script hidden>${[300,400,500,650].map(n=>`<button type="button" data-budget="${n*1000}" aria-pressed="false">${n} 000 kr</button>`).join('')}</div>
  <fieldset class="priorities" data-buyer-script hidden disabled><legend>Hva er viktigst for deg?</legend>
  ${[['price','wallet','Lavest pris'],['range','range','Lengst elrekkevidde'],['space','boot','Størst bagasjerom'],['towing','tow','Størst tilhengervekt']].map(([value,symbol,label])=>
    `<label><input type="radio" name="priority" value="${value}"${value==='price'?' checked':''}>${icon(symbol,22)}<span>${label}</span></label>`).join('')}
  </fieldset><label class="check-label finance-toggle"><input type="checkbox" name="verified" value="1"> Kun priser sjekket hos bilmerket</label><div class="purchase-actions"><button class="button dark" type="submit" id="buyer-next"><span>Vis i biloversikten</span> ${icon('arrow',17)}</button></div></fieldset>
  <fieldset data-buyer-step="2" tabindex="-1" hidden disabled><legend>Hva må bilen ha?</legend><div class="loan-fields">
  <label id="buyer-range">Min. elrekkevidde (km)<input type="number" name="range" min="1" max="1500" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  <label>Min. seter<select name="seats">${option('','Valgfritt')}${[4,5,6,7,8,9].map(value=>option(value)).join('')}</select></label>
  <label>Min. bagasjerom (l)<input type="number" name="boot" min="1" max="5000" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  <label>Min. tilhengervekt (kg)<input type="number" name="tow" min="1" max="5000" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  </div><label class="check-label finance-toggle"><input type="checkbox" name="awd" value="1"> Må ha firehjulstrekk</label>
  <div class="purchase-actions"><button class="button light" type="button" id="buyer-back">Tilbake</button><button class="button dark" type="submit">Vis aktuelle biler</button></div></fieldset>
  </form>
  <aside class="panel buyer-preview" aria-label="Forhåndsvisning">
    <div id="buyer-count" role="status"></div>
    <div id="buyer-preview"></div>
    <a class="text-link" href="/biler/">Gå til biloversikten ${icon('arrow',16)}</a>
  </aside></section>
  <section class="wrap section" id="buyer-results" aria-labelledby="buyer-results-title" hidden>
  <div class="section-heading"><div><h2 id="buyer-results-title" tabindex="-1">Aktuelle biler</h2><p id="buyer-results-summary" aria-live="polite"></p></div><div class="purchase-actions"><button class="button light" type="button" id="buyer-edit">Endre krav</button></div></div>
  <div class="cards" id="buyer-confirmed"></div>
  <div class="show-more"><button class="button light" type="button" id="buyer-more" hidden>Vis flere</button></div>
  <div id="buyer-uncertain"></div></section>`;
}

export function ownershipPage(data={cars:[]},{query}={}) {
  const requested = [...new Set(new URLSearchParams(query).get('biler')?.split(','))];
  const byId = new Map((requested.length ? data.cars : []).map(car=>[car.id,car]));
  const linkedCars = requested.map(id=>byId.get(id)).filter(Boolean).slice(0,comparisonLimit);
  const field = (name,label,min,max,step) => numericField(name,label,defaultCostSettings[name],min,max,step);
  return `<section class="wrap page-head">${breadcrumb([null,'Eierkostnad'])}<h1>Hva koster bilen å eie?</h1><p>Sammenlign biler med samme eiertid og kjørelengde.</p></section>
  <section class="wrap section snug"><form id="ownership-form">
  <div class="ownership-output" id="ownership-results" hidden></div>
  <p id="ownership-status" class="visually-hidden" role="status"></p>
  <div class="panel purchase-form"><h2>Velg biler</h2><div class="ownership-selected" id="ownership-selected"></div>
  <div class="ownership-picker" id="ownership-picker" hidden>
    <label for="ownership-search">Søk etter bilmodell eller variant</label>
    <input id="ownership-search" type="search" placeholder="F.eks. Škoda Elroq" autocomplete="off" aria-describedby="ownership-search-status">
    <p id="ownership-search-status" class="source-meta" role="status"></p>
    <ul id="ownership-matches" class="ownership-matches" aria-label="Biler som passer søket"></ul>
  </div>
  <noscript><div class="prose"><p>Eierkostnad beregnes med JavaScript. Du kan fortsatt åpne bilsidene for å se pris og spesifikasjoner.</p>
    ${linkedCars.length ? `<ul aria-label="Biler fra lenken">${linkedCars.map(car=>`<li><a href="${carHref(car.id)}">${esc(carTitle(car)+' '+car.trim)}</a></li>`).join('')}</ul>` : ''}
  </div></noscript>
  <div class="purchase-actions"><button class="button light small" id="ownership-add" type="button" aria-expanded="false" aria-controls="ownership-picker" hidden>Legg til en bil</button><a class="text-link" href="/biler/">Se biloversikten ${icon('arrow',16)}</a></div></div>
  <fieldset id="ownership-basis" class="ownership-basis" hidden><legend>Samme for alle bilene</legend>
    ${field('years','Eiertid (år)',1,15)}
    ${field('annualKm','Kjørelengde per år (km)',0,100000)}
  </fieldset>
  <details class="panel purchase-form ownership-settings" hidden><summary>Juster lån, energi og andre utgifter</summary><p class="source-meta">Startverdiene er regneeksempler. Velg et registrert kampanjelån på bilen for å bruke vilkårene i tilbudet.</p>
  <div class="ownership-fields">
    ${field('fuelPrice','Drivstoffpris (kr/l)',0,100,'0.01')}
    ${field('depositPercent','Egenkapital (%)',0,100)}
    ${field('termYears','Lånets løpetid (år)',1,15)}
    ${field('rate','Nominell lånerente (%)',0,50,'0.01')}
    ${field('setup','Etableringsgebyr (kr)',0,20000)}
    ${field('monthlyFee','Termingebyr (kr/mnd.)',0,1000)}
    ${field('otherAnnual','Bom, parkering og annet (kr/år)',0,250000)}
  </div><fieldset class="charge-settings" id="ownership-charge-settings"><legend>Lading</legend><div class="ownership-fields">
    ${field('electricityPrice','Hjemmelading (kr/kWh)',0,100,'0.01')}
    ${field('chargeAwayPercent','Andel av strømmen ladet borte (%)',0,100)}
    <div id="away-price-field" hidden>${field('awayElectricityPrice','Lading borte (kr/kWh)',0,100,'0.01')}</div>
  </div><p class="source-meta" id="ownership-electricity-mix" hidden></p></fieldset></details>
  <div class="cards ownership-cars" id="ownership-cars"></div>
  </form></section>
  <section class="wrap section snug" aria-label="Slik beregnes kostnaden"><p class="ownership-method">Eierkostnad fordeler verditap, renter, gebyrer og drift over eiertiden. Det månedlige beløpet du betaler inkluderer avdrag og drift. Betaling ved kjøp er egenkapital og eventuelle gebyrer som betales med en gang.</p></section>`;
}
