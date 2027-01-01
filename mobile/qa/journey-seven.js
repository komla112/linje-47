globalThis.bilGuideVerifySeven = async () => {
  const assert = (condition,message) => { if (!condition) throw Error(message); };
  const find = selector=>{
    const field = document.querySelector(selector);
    assert(field,'Mangler kontroll: '+selector);
    return field;
  };
  const click = selector=>find(selector).click();
  const action = (name,id)=>click('[data-do="'+name+'"]'+(id ? '[data-id="'+id+'"]' : ''));
  const tab = id=>click('#nav [data-id="'+id+'"]');
  const set = (selector,value)=>{
    const field = find(selector);
    field.value = value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const tick = ()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const car = 'volvo-ex30-p5-long-range-plus';
  const id = '[data-id="'+car+'"]';
  const text = selector=>find(selector).textContent;
  const compareButton = '.detail-actions [data-do=compare-toggle]';
  const favoriteButton = '.detail-icons [data-do=favorite]';
  const results = [];

  window.bilGuideRoute('https://bilkjopsguiden.no/biler/'+car+'/');
  assert(text('.detail-title h1').includes('EX30'),'Eksakt variant manglet');
  if (find(favoriteButton).getAttribute('aria-pressed')==='false') click(favoriteButton);
  click(favoriteButton);
  action('undo');
  assert(find(favoriteButton).getAttribute('aria-pressed')==='true','Angre gjenopprettet ikke bilen');
  if (find(compareButton).getAttribute('aria-pressed')==='false') {
    tab('compare');
    while (document.querySelectorAll('.compare-picks li').length>=3) click('.compare-picks [data-do=compare-toggle]');
    tab('search');
    click(compareButton);
  }
  click(compareButton);
  action('undo');
  assert(find(compareButton).getAttribute('aria-pressed')==='true','Angre gjenopprettet ikke sammenligningen');
  results.push('Angre bil og sammenligning');

  assert(!find('#vehicle-specs').open && find('.detail-essentials dd'),'Bilens nøkkeltall skal komme først');
  click('#vehicle-specs summary');
  click('.reportable [data-do=report][data-field=range]');
  assert(find('#report-form textarea').value.includes('WLTP-rekkevidde') &&
    find('#report-form textarea').value.includes('P5 Long Range Plus'),'Feilrapporten mistet variant eller spesifikasjon');
  action('close');
  results.push('Feilrapport fra spesifikasjon');

  action('drive',car);
  const oldProgress = parseInt(text('#drive-progress'),10);
  if (oldProgress<6) {
    action('drive-next');
    assert(parseInt(text('#drive-progress'),10)===oldProgress+1,'Neste steg oppdaterte ikke sjekklisten');
  }
  set('#drive-form textarea','Testnotat om sikt.');
  action('quotes',car);
  const dealerTag = Date.now().toString().slice(-6);
  const earlyDealer = 'Vest QA '+dealerTag;
  for (const [dealer,price,delivery] of [['Sentrum QA '+dealerTag,'359000','2027-10-19'],[earlyDealer,'356000','2027-09-17']]) {
    click('[data-do=edit-quote]:not([data-quote])');
    set('#quote-form [name=dealer]',dealer);
    set('#quote-form [name=price]',price);
    assert(text('#quote-preview-note').includes('gebyrer og vinterhjul'),'Tilbudssummen må vise hvilke tillegg som er uavklarte');
    set('#quote-form [name=tires]','extra');
    set('#quote-form [name=tiresPrice]','7500');
    assert(text('#quote-preview-amount').replace(/\D/g,'')===String(Number(price)+7500),'Hjulene manglet i tilbudssummen');
    set('#quote-form [name=tires]','unknown');
    assert(text('#quote-preview-amount').replace(/\D/g,'')===price,'En skjult hjulpris ble lagt til');
    set('#quote-form [name=delivery]',delivery);
    click('#quote-form [type=submit]');
  }
  const offer = [...document.querySelectorAll('.quote-card')].find(card=>card.textContent.includes(earlyDealer));
  assert(offer.querySelector('.quote-delivery').textContent.includes('Tidligst oppgitt'),'Tidligste levering ble ikke markert');
  offer.querySelector('[data-do=dealer-questions]').click();
  assert(find('#dealer-questions').value.includes('vinterhjul') &&
    !find('#dealer-questions').value.includes('Når kan bilen leveres?'),'Spørsmålene må følge manglende vilkår');
  action('close');
  action('purchase-summary',car);
  assert(!text('#summary-preview').includes('Testnotat om sikt') && !find('#summary-form textarea').value.includes('Testnotat om sikt'),'Private notater ble tatt med automatisk');
  click('#summary-form [name=includeNotes]');
  assert(text('#summary-preview').includes('Testnotat om sikt') && find('#summary-form textarea').value.includes('Testnotat om sikt'),'Notatvalget virket ikke');
  action('close');
  offer.querySelector('[data-do=edit-quote]').click();
  set('#quote-form [name=dealer]','Ulagret endring');
  action('ask-remove-quote',car);
  action('cancel-remove-quote');
  assert(find('#quote-form [name=dealer]').value==='Ulagret endring','Avbryt fjerning skal beholde skjemaet');
  action('ask-remove-quote',car);
  action('remove-quote',car);
  assert(!text('.quote-grid').includes(earlyDealer),'Tilbudet ble ikke fjernet');
  action('undo');
  assert(text('.quote-grid').includes(earlyDealer),'Angre gjenopprettet ikke tilbudet');
  results.push('Prøvekjøring, levering, spørsmål, kjøpsgrunnlag og Angre tilbud');

  for (const [dealer,price] of [['Sentrum QA '+dealerTag,'359000'],[earlyDealer,'356000']]) {
    const quote = [...document.querySelectorAll('.quote-card')].find(card=>card.querySelector('h2').textContent===dealer);
    quote.querySelector('[data-do=cost-from-quote]').click();
    assert(text('.cost-card').includes('Tilbud fra '+dealer),'Beregningen mistet valgt forhandler');
    assert(find('#cost-form [name=price]').value===price,'Beregningen brukte et annet tilbud');
    assert(find('.cost-warning').textContent.includes('gebyrer'),'Uavklarte tillegg manglet ved beløpet');
    assert(!find('#cost-result details').open && text('.cost-primary-numbers').includes('Eierkostnad per måned') &&
      find('.cost-primary-numbers').querySelectorAll('dd').length===3,
      'Hovedanslaget og regnestykket må ha forskjellig prioritet');
    click('#cost-result details summary');
    assert(text('.scenario-grid').includes('Forsiktig') && text('.cost-key-numbers').includes('Betales ved kjøp'),
      'Detaljene i det fullstendige regnestykket mangler');
    action('back');
  }
  results.push('Direkte beregning med eksakt tilbud og et rolig kostnadsresultat');

  action('cost',car);
  action('cost-adjust');
  click('#cost-common summary');
  set('#cost-form [name=tradeIn]','75000');
  await tick();
  window.bilGuideRoute('saved');
  action('saved-section','drafts');
  action('resume-draft',car);
  assert(find('#cost-form [name=tradeIn]').value==='75000','Lagret åpnet feil beregningskladd');
  const breakdown = find('#cost-result details');
  if (!breakdown.open) breakdown.querySelector('summary').click();
  const financing = text('#cost-result details[open] .cost-key-numbers');
  assert(financing.includes('Lån ved kjøp') &&
    financing.replace(/\s/g,'').includes('75000'),'Innbyttet manglet i regnestykket');
  action('purchase-summary');
  assert(find('#summary-form textarea').value.includes('per måned'),'Kjøpsgrunnlaget manglet eierkostnad');
  action('close');
  click('#cost-form [type=submit]');
  window.bilGuideRoute('saved');
  action('saved-section','drafts');
  action('saved-calculation',car);
  assert(text('#sheet-title')==='Lagret beregning' && text('#summary-preview').includes('per måned'),'En lagret beregning skal kunne finnes igjen');
  action('edit-saved-cost',car);
  assert(find('#cost-form [name=tradeIn]').value==='75000','Den lagrede beregningen mistet innbytteverdien');
  results.push('Innbytte og beregning i kjøpsgrunnlag');

  tab('home');
  find('#home-search').requestSubmit();
  assert(text('.recent-cars').includes('P5 Long Range Plus'),'Nylig sett mistet valgt variant');
  set('#query','Volvo EX30');
  await tick();
  if (find('[data-do=save-search]').getAttribute('aria-pressed')==='false') action('save-search');
  window.bilGuideRoute('saved');
  action('saved-section','searches');
  const search = [...document.querySelectorAll('.saved-searches li')].find(item=>item.textContent.includes('Volvo EX30'));
  search.querySelector('[data-do=remove-search]').click();
  action('undo');
  assert(text('.saved-searches').includes('Volvo EX30'),'Angre gjenopprettet ikke søket');
  results.push('Nylig sett og Angre søk');

  if (!find('#backup-panel').open) click('#backup-panel summary');
  action('archive');
  set('#hunt-form [name=name]','Biljakt QA');
  click('#hunt-form [type=submit]');
  tab('compare');
  assert(!document.querySelector('.compare-picks li'),'En ny biljakt skal starte tom');
  tab('saved');
  assert(find('.empty-import') && !find('#backup-panel').open,'Tom Lagret må tilby import uten å åpne verktøy');
  click('#backup-panel summary');
  action('archives');
  assert(text('.archive-card h2').includes('Biljakt QA'),'Arkivet manglet den forrige biljakten');
  click('.archive-cars summary');
  assert(text('.archive-cars ul').includes('P5 Long Range Plus'),'Arkivet skal vise hvilken variant som er lagret');
  action('reopen-archive');
  click('#hunt-form [type=submit]');
  assert(find('.saved-content [data-do=quotes]'+id),'Tilbudet forsvant ved gjenåpning');
  tab('compare');
  assert(find('.compare-picks [data-do=detail]'+id),'Sammenligningen forsvant ved gjenåpning');
  results.push('Arkiv, tom biljakt og gjenåpning');

  window.bilGuideRoute('share:https://www.volvocars.com/no/cars/ex30-electric/');
  assert(text('#sheet').includes('Volvo EX30'),'Forhandlerlenken foreslo ingen riktig modell');
  action('close');
  results.push('Modellforslag fra delt forhandlerlenke');

  tab('home');
  const continuation = find('.home-continuation .resume-choice');
  assert(find('#home-search').compareDocumentPosition(continuation) & Node.DOCUMENT_POSITION_FOLLOWING,
    'Fortsett skal være tilgjengelig under søket på oversikten');
  find('#home-search').requestSubmit();
  action('filters');
  set('#filter-form [name=price]','650000');
  if (!find('#filter-vehicle').open) click('#filter-vehicle summary');
  if (!find('#filter-capacity').open) click('#filter-capacity summary');
  set('#filter-form [name=fuel]','Elbil');
  set('#filter-form [name=range]','400');
  set('#filter-form [name=brand]','Audi');
  set('#filter-form [name=seats]','5');
  set('#filter-form [name=show]','variants');
  click('#apply-filters');
  assert(document.querySelectorAll('#filter-pills [data-do=remove-filter]').length===2 &&
    text('[data-do=filters-more]')==='+2 filtre','Hurtigvalgene og to filterbrikker skal vises før resten samles');
  const root = document.documentElement;
  const systemText = parseInt(root.style.getPropertyValue('--text-size'),10) || 100;
  window.bilGuideTextSize('200');
  await tick();
  assert(root.scrollWidth<=root.clientWidth+1,'Aktive filtre må ikke gi vannrett rulling ved 200 % tekst');
  action('filters-more');
  assert(find('#apply-filters').getBoundingClientRect().bottom<=innerHeight,'Filterknappen må være synlig ved 200 % tekst');
  assert(document.querySelectorAll('#sheet-filter-pills button').length===6,'Alle aktive filtre skal kunne fjernes');
  action('remove-sheet-filter','brand');
  assert(text('[data-do=filters-more]')==='+2 filtre','En kladd skal ikke endre trefflisten med en gang');
  click('#apply-filters');
  assert(text('[data-do=filters-more]')==='+1 filter','Fjernet filter skal oppdatere antallet');
  window.bilGuideTextSize(String(systemText));
  await tick();
  results.push('Seks filtre samlet og redigert i eksisterende panel');

  tab('home');
  find('#home-search').requestSubmit();
  const searchCards = Array.from(document.querySelectorAll('#result-cards .compact-main'));
  assert(searchCards.length>=4,'Prøven trenger minst fire treff');
  const favorite = searchCards[0].closest('.compact-car').querySelector('[data-do=favorite]');
  const label = searchCards[0].getAttribute('aria-label');
  assert(label.includes(' · ') && /kr|pris avventes/i.test(label),'Treffets tilgjengelighetsnavn må ha pris');
  favorite.focus({preventScroll:true});
  favorite.click();
  assert(favorite.isConnected && document.activeElement===favorite,'Lagre må beholde fokus og samme knapp');
  favorite.click();

  let picked = Number(find('#nav [data-id=compare] b')?.textContent ?? 0);
  for (const entry of searchCards) {
    if (picked>=3) break;
    const compare = entry.closest('.compact-car').querySelector('[data-do=compare-toggle][aria-pressed=false]');
    if (compare) { compare.click(); picked++; }
  }
  tab('compare');
  const picks = ()=>Array.from(document.querySelectorAll('.compare-picks [data-do=detail]'),item=>item.dataset.id);
  const original = picks();
  assert(original.length===3,'Prøven trenger tre biler i sammenligningen');
  tab('search');
  const candidate = find('#result-cards [data-do=compare-toggle][aria-pressed=false]');
  const scroller = document.querySelector('#search-pane') || document.scrollingElement;
  candidate.scrollIntoView({block:'center'});
  const scroll = scroller.scrollTop;
  click('#result-cards [data-do=compare-toggle][aria-pressed=false]');
  action('replace-compare',original[1]);
  await tick();
  assert(Math.abs(scroller.scrollTop-scroll)<30,'Trefflisten flyttet seg ved bytte');
  assert(candidate.isConnected && candidate.getAttribute('aria-pressed')==='true','Valgt bil må oppdateres på stedet');
  tab('compare');
  assert(picks().join(',')===[original[0],candidate.dataset.id,original[2]].join(','),'Byttet må bevare plass og rekkefølge');
  action('undo');
  assert(picks().join(',')===original.join(','),'Angre må gjenopprette sammenligningen');
  results.push('Tilgjengelig pris, stabilt fokus og bytte av fjerde bil med Angre');
  return results;
};
