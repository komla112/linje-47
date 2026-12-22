import { breadcrumb, icon, option } from './view.js';

const numericField = (name,label,value,min,max,step='1') => `<label>${label}<input name="${name}" type="number" min="${min}" max="${max}" value="${value}" step="${step}" inputmode="${step==='1'?'numeric':'decimal'}" required></label>`;

export function buyerPage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Bilvelger'])}<h1>Finn biler som passer kravene dine</h1><p>Sett budsjettet, velg hva bilen må kunne, og få en kortliste du kan sammenligne.</p></section>
  <section class="wrap section snug purchase-layout"><form id="buyer-form" class="panel purchase-form">
  <p class="form-progress" id="buyer-progress" aria-live="polite">Trinn 1 av 2</p>
  <fieldset data-buyer-step="1"><legend>Hva kan bilen koste?</legend><div class="loan-fields">
  <label>Makspris (kr)<input type="number" name="price" min="1" max="25000000" step="1" placeholder="F.eks. 350 000" inputmode="numeric"></label>
  <label>Drivstoff<select name="fuel">${['','Elbil','Ladbar hybrid','Hybrid','Bensin','Diesel'].map(value=>option(value,value||'Alle drivstoff')).join('')}</select></label>
  <label>Viktigst for deg<select name="priority">${option('price','Lavest pris')}${option('range','Lengst elrekkevidde')}${option('space','Størst bagasjerom')}${option('towing','Størst tilhengervekt')}</select></label>
  </div><label class="check-label finance-toggle"><input type="checkbox" name="verified" value="1"> Kun priser sjekket hos bilmerket</label><div class="purchase-actions"><button class="button dark" type="button" id="buyer-next">Neste</button></div></fieldset>
  <fieldset data-buyer-step="2" hidden disabled><legend>Hva må bilen ha?</legend><div class="loan-fields">
  <label>Min. elektrisk rekkevidde (km)<input type="number" name="range" min="1" max="1500" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  <label>Min. seter<select name="seats">${option('','Valgfritt')}${[4,5,6,7,8,9].map(value=>option(value)).join('')}</select></label>
  <label>Min. bagasjerom (l)<input type="number" name="boot" min="1" max="5000" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  <label>Min. tilhengervekt (kg)<input type="number" name="tow" min="1" max="5000" step="1" placeholder="Valgfritt" inputmode="numeric"></label>
  </div><label class="check-label finance-toggle"><input type="checkbox" name="awd" value="1"> Må ha firehjulstrekk</label>
  <div class="purchase-actions"><button class="button light" type="button" id="buyer-back">Tilbake</button><button class="button dark" type="submit">Vis aktuelle biler</button></div></fieldset>
  </form><aside class="purchase-aside"><h2>Velg det som er viktigst</h2><p>Kravene du setter må være oppfylt. Prioriteringen bestemmer rekkefølgen på treffene.</p><p>Biler med manglende tall kan vises separat, slik at du vet hva du må sjekke med forhandleren.</p><a class="text-link" href="/biler/">Gå til alle biler ${icon('arrow',16)}</a></aside></section>
  <section class="wrap section" id="buyer-results" aria-labelledby="buyer-results-title" hidden>
  <div class="section-heading"><div><h2 id="buyer-results-title" tabindex="-1">Aktuelle biler</h2><p id="buyer-results-summary" aria-live="polite"></p></div><div class="purchase-actions"><button class="button light" type="button" id="buyer-edit">Endre krav</button><a class="button light" id="buyer-more" href="/biler/">Se alle treff</a></div></div>
  <div class="cards" id="buyer-confirmed"></div><div id="buyer-uncertain"></div></section>`;
}

export function ownershipPage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Eierkostnad'])}<h1>Hva koster bilen å eie?</h1><p>Sammenlign opptil tre biler over samme tidsperiode. Bruk dine egne tall for å se hva som utgjør forskjellen.</p></section>
  <section class="wrap section snug"><form id="ownership-form">
  <div class="panel purchase-form"><h2>Velg biler</h2><div class="ownership-selected" id="ownership-selected"></div>
  <div class="ownership-picker" id="ownership-picker">
    <label for="ownership-search">Søk etter bilmodell eller variant</label>
    <input id="ownership-search" type="search" placeholder="F.eks. Škoda Elroq" autocomplete="off" aria-describedby="ownership-search-status">
    <p id="ownership-search-status" class="source-meta" role="status"></p>
    <ul id="ownership-matches" class="ownership-matches" aria-label="Biler som passer søket"></ul>
  </div>
  <div class="purchase-actions"><button class="button light small" id="ownership-add" type="button" aria-expanded="false" aria-controls="ownership-picker" hidden>Legg til en bil</button><a class="text-link" href="/biler/">Se biloversikten ${icon('arrow',16)}</a></div></div>
  <div class="section snug ownership-output" id="ownership-results" aria-live="polite"></div>
  <details class="panel purchase-form ownership-settings"><summary>Juster kjørelengde, rente og andre felles tall</summary><p class="source-meta">Startverdiene er regneeksempler. Velg et registrert kampanjelån på bilen for å bruke vilkårene i tilbudet.</p>
  <div class="ownership-fields">
    ${numericField('years','Eiertid (år)',5,1,15)}
    ${numericField('annualKm','Kjørelengde per år (km)',15000,0,100000)}
    ${numericField('electricityPrice','Strømpris (kr/kWh)',1.2,0,100,'0.01')}
    ${numericField('fuelPrice','Drivstoffpris (kr/l)',23,0,100,'0.01')}
    ${numericField('depositPercent','Egenkapital (%)',20,0,100)}
    ${numericField('termYears','Lånets løpetid (år)',8,1,15)}
    ${numericField('rate','Nominell lånerente (%)',7.5,0,50,'0.01')}
    ${numericField('setup','Etableringsgebyr (kr)',0,0,20000)}
    ${numericField('monthlyFee','Termingebyr (kr/mnd.)',0,0,1000)}
    ${numericField('otherAnnual','Bom, parkering og annet (kr/år)',0,0,250000)}
  </div></details>
  <div class="cards ownership-cars" id="ownership-cars"></div>
  </form></section>
  <section class="wrap section snug" aria-label="Slik beregnes kostnaden"><p class="ownership-method">Eierkostnad fordeler verditap, renter, gebyrer og drift over eiertiden. Det månedlige beløpet du betaler inkluderer avdrag og drift. Betaling ved kjøp er egenkapital og eventuelle gebyrer som betales med en gang.</p></section>`;
}

export function installPage() {
  return `<section class="wrap page-head">${breadcrumb([null,'Installer appen'])}<h1>Ha Bilkjøpsguide på hjemskjermen</h1><p>Åpne bilvelgeren, favorittene og sammenligningen direkte som en app.</p></section>
  <section class="wrap section snug guide-paths">
    <article class="panel need-card"><span class="route-icon">${icon('car',24)}</span><h2>iPhone og iPad</h2><p>Åpne nettsiden i Safari, trykk på Del og velg Legg til på Hjem-skjerm.</p></article>
    <article class="panel need-card"><span class="route-icon">${icon('car',24)}</span><h2>Android og datamaskin</h2><p>Åpne nettleserens meny og velg Installer app, eller bruk installasjonsikonet i adresselinjen.</p><button class="button dark" type="button" id="install-app" hidden>Installer Bilkjøpsguide</button></article>
  </section>
  <section class="wrap section"><div class="panel need-card"><h2>På nett og på farten</h2><p>Favoritter og egne kalkyletall lagres på enheten. Har du åpnet bilsidene i appen før, kan tilgjengelige lagrede sider vises ved nettutfall. Sjekk alltid de nyeste tilbudsvilkårene før du bestiller.</p><a class="text-link" href="/bilvelger/">Start bilvelgeren ${icon('arrow',16)}</a></div></section>`;
}
