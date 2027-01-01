import { carHref, carOffers, carTitle, dateLabel, escapeHtml, marketPrice, nok, pct, priceEvidence, priceProvenance } from './core.js';
import { financingQuote, priceWithAdditions, purchaseSelection } from './purchase.js';

const ordinaryFields = ['price','deposit','years','market','setup','monthlyFee'];
const campaignFields = ['financePrice','financeDeposit','financeYears','afterRate','introRate','introMonths','financeSetup','financeFee'];
const boundForms = new WeakSet();

function paymentCard(title,quote,terms) {
  if (quote.minimum!=null) return `<article class="panel"><h2>${title}</h2><p>Kampanjen krever minst ${nok(quote.minimum)} i egenkapital.</p></article>`;
  if (quote.needsLoan) return `<article class="panel"><h2>${title}</h2><p>Kampanjeprisen krever at du tar opp lån.</p></article>`;
  if (quote.total==null) return `<article class="panel"><h2>${title}</h2><p>Sjekk pris, løpetid, rente og egenkapital i skjemaet.</p></article>`;

  const [first,later] = quote.phases;
  const numbers = [
    ['Bilpris',terms.price],
    ['Egenkapital',terms.deposit],
    ['Lånebeløp',quote.principal],
    ['Renter og oppgitte gebyrer',quote.expense],
    [quote.missingFees?'Sum med kjente gebyrer':'Totalt inkl. egenkapital',quote.total]
  ];
  return `<article class="panel"><h2>${title}</h2>${first ? `<p class="monthly">${nok(first.amount)}</p>
    <p class="source-meta">per måned i ${first.months} mnd. ved ${pct(first.rate)} nominell rente</p>` : '<p class="monthly">Kontantkjøp</p>'}
    ${later ? `<p class="loan-after"><strong>${nok(later.amount)} per måned</strong> i de neste ${later.months} månedene ved ${pct(later.rate)} nominell rente.</p>` : ''}
    ${quote.missingFees?'<p class="loan-incomplete">Ett eller flere gebyrer mangler. Beregningen bruker de oppgitte gebyrene.</p>':''}
    <dl class="loan-details">${numbers.map(([label,amount])=>`<div><dt>${label}</dt><dd>${nok(amount)}</dd></div>`).join('')}</dl></article>`;
}

export function bindFinance(data,byId,params) {
  const form = document.getElementById('loan-form');
  if (!form || boundForms.has(form)) return;
  const field = name => form.elements[name];
  const value = name => field(name).value===''?null:field(name).valueAsNumber;
  const valid = names => names.every(name=>field(name).validity.valid);
  const intro = document.getElementById('loan-intro');
  const separateTerms = document.getElementById('separate-loan-terms');
  const output = document.getElementById('loan-results');
  const car = byId.get(params.get('bil'));
  const requestedOffer = params.get('tilbud');
  const available = car ? carOffers(data,car.id).filter(offer=>offer.kind==='Rente') : [];
  const offer = requestedOffer ? available.find(item=>item.id===requestedOffer) : available.find(item=>priceEvidence(item).verified) || available[0];
  const selection = car ? purchaseSelection(car,params) : null;
  let basePrice;

  if (car || requestedOffer) {
    const context=[];
    if (car) {
      const price = marketPrice(car,data.offers);
      basePrice = price.value;
      field('price').value = field('financePrice').value = priceWithAdditions(basePrice,selection) ?? '';
      context.push(`<a class="text-link" href="${carHref(car.id)}">${escapeHtml(carTitle(car))} · ${escapeHtml(car.trim)}</a>`,escapeHtml(priceProvenance(price)));
      if (selection.added) context.push('Prisen inkluderer '+nok(selection.added)+' fra valgte tilvalg, andre tillegg og eventuell ekstra levering. Bekreft at beløpene kan inngå i finansieringen.');
    }
    if (offer) {
      const checked = priceEvidence(offer);
      context.push(`<a class="text-link" href="${escapeHtml(offer.source)}" target="_blank" rel="noopener noreferrer">Se tilbudet</a>
        · Til ${dateLabel(offer.end)} · ${pct(offer.effective)} effektiv rente i bankens eksempel.
        ${checked.verified ? 'Sjekket hos bilmerket' : 'Vilkår må bekreftes'} ${dateLabel(offer.checked)}.`);
    } else if (requestedOffer) {
      context.push('Tilbudet er ikke aktivt. Du kan fortsatt regne med egne vilkår.');
    }
    document.getElementById('loan-context').innerHTML = '<p class="loan-context">'+context.join('<br>')+'</p>';
  }

  if (offer) {
    field('intro').checked=true;
    field('matched').checked=true;
    const price=priceWithAdditions(offer.financePrice??basePrice,selection);
    field('financePrice').value=price??'';
    field('years').value=field('financeYears').value=offer.loanYears;
    if (price!=null) field('deposit').value=field('financeDeposit').value=Math.min(price,Math.max(value('deposit'),Math.ceil(price*offer.minDeposit/100)));
    field('introRate').value=offer.rate;
    field('afterRate').value=offer.afterRate;
    field('introMonths').value=offer.months;
    field('financeSetup').value=offer.setup??'';
    field('financeFee').value=offer.monthlyFee??'';
    field('financeSetupFinanced').checked=offer.setupFinanced===true;
    document.getElementById('offer-term-note').textContent='Tilbudet er registrert med '+offer.loanYears+' års løpetid. Sjekk med forhandleren ved andre løpetider.';
  }

  function result() {
    const useIntro=field('intro').checked;
    intro.hidden=intro.disabled=!useIntro;
    const matched=field('matched').checked;
    separateTerms.hidden=separateTerms.disabled=matched;
    const standard={
      price:value('price'),deposit:value('deposit'),years:value('years'),rate:value('market'),
      setup:value('setup'),monthlyFee:value('monthlyFee'),setupFinanced:field('setupFinanced').checked
    };
    const market=valid(ordinaryFields)?financingQuote(standard):{};
    output.innerHTML=paymentCard('Ordinært billån',market,standard);
    if (!useIntro) {
      if (market.principal) {
        const payments=[7,7.5,8].map(rate=>`<div><dt>${pct(rate)} nominell rente</dt><dd>${nok(financingQuote({...standard,rate}).regular)} / mnd.</dd></div>`);
        output.insertAdjacentHTML('beforeend',`<article class="panel"><h2>Hvis renten endres</h2><dl class="loan-details">${payments.join('')}</dl></article>`);
      }
      return;
    }

    const campaign={
      price:value('financePrice'),deposit:matched?standard.deposit:value('financeDeposit')??standard.deposit,
      years:matched?standard.years:value('financeYears')??standard.years,rate:value('afterRate'),introRate:value('introRate'),
      introMonths:value('introMonths'),setup:value('financeSetup'),monthlyFee:value('financeFee'),
      setupFinanced:field('financeSetupFinanced').checked
    };
    const sharedTermsValid=!matched || valid(['years','deposit']);
    const promotion=sharedTermsValid && valid(campaignFields)?financingQuote(campaign,{minDeposit:offer?.minDeposit??0,requiresLoan:true}):{};
    output.insertAdjacentHTML('beforeend',paymentCard('Kampanjelån',promotion,campaign));
    if (market.total==null || promotion.total==null) return;
    if (market.missingFees || promotion.missingFees) {
      output.insertAdjacentHTML('beforeend','<article class="panel"><h2>Sammenlign totalsummen</h2><p>Fyll inn gebyrene for begge lån for å se forskjellen i totalkostnad.</p></article>');
      return;
    }
    const difference=Math.round(promotion.total-market.total);
    const summary=difference===0?'Tilbudene har samme totalsum.':`Kampanjelånet koster ${nok(Math.abs(difference))} ${difference>0?'mer':'mindre'} totalt med disse tallene.`;
    const conditions=standard.years!==campaign.years || standard.deposit!==campaign.deposit ? ' Tilbudene har ulik løpetid eller egenkapital. Sjekk hva som betales ved kjøp og per måned.' : '';
    output.insertAdjacentHTML('beforeend',`<article class="panel"><h2>Sammenlign totalsummen</h2><p>${summary}${conditions}</p></article>`);
  }

  boundForms.add(form);
  form.addEventListener('submit',event=>event.preventDefault());
  form.addEventListener('input',event=>{
    if (event.target.name==='price' && !offer && !field('intro').checked) field('financePrice').value=field('price').value;
    result();
  });
  result();
}
