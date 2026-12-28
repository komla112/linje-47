import XCTest

private let purchaseScenario = #"""
(async () => {
  const assert = (condition, description) => {
    if (!condition) throw Error(description);
  };
  const find = selector => {
    const element = document.querySelector(selector);
    assert(element, 'Mangler kontroll: ' + selector);
    return element;
  };
  const click = selector => find(selector).click();
  const action = (name,id) => click('[data-do="' + name + '"]' + (id ? '[data-id="' + id + '"]' : ''));
  const tab = id => click('#nav [data-id="' + id + '"]');
  const input = (selector,value) => {
    const field = find(selector);
    field.value = value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
  };
  const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const search = async value => {
    input('#query',value);
    find('#search-form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
    await frame();
  };
  const compare = async (query,id) => {
    await search(query);
    click('#result-cards [data-do="detail"][data-id="' + id + '"]');
    assert(find('main').dataset.view==='detail','Riktig variant skal åpnes');
    if (find('main [data-do="compare-toggle"]').getAttribute('aria-pressed')==='false') action('compare-toggle',id);
  };

  const summary = document.createElement('p');
  summary.className = 'section panel';
  summary.id = 'native-scenario-result';
  try {
    for (let i=0; i<120 && !document.querySelector('#home-search'); i++) await new Promise(resolve=>setTimeout(resolve,100));
    assert(document.querySelector('#home-search'),'Appen lastet ikke forsiden');
    action('buyer');
    input('#buyer-form [name=price]','400000');
    click('#buyer-form button[type=submit]');
    assert(find('#matches').textContent.includes('Innenfor budsjettet'),'Bilvelger må forklare treffet');

    tab('search');
    action('filters');
    const apply = find('#apply-filters');
    const first = apply.textContent;
    assert(apply.getBoundingClientRect().bottom <= innerHeight,'Filterknappen må være synlig');
    input('#filter-form [name=price]','200000');
    assert(first !== apply.textContent,'Filteret må vise nytt antall treff');
    action('reset-filters');
    assert(first === apply.textContent,'Nullstill må gjenopprette standardvalgene');
    click('#filter-extra summary');
    input('#filter-form [name=show]','models');
    click('#apply-filters');
    assert(find('[data-do=remove-filter][data-id=show]').textContent.startsWith('Én per modell'),'Feil tekst for visningsfilter');
    action('filters');
    input('#filter-form [name=price]','1');
    click('#apply-filters');
    find('.closest-results [data-id=price]');
    action('relax-filter','price');
    find('#result-cards .compact-car');
    action('remove-filter','price');

    await search('Volov EX30');
    action('suggestion','Volvo EX30');
    click('#result-cards [data-do=detail]');
    action('variants');
    const volvo = 'volvo-ex30-p5-long-range-plus';
    const kia = 'kia-ev3-air-standard-range';
    const tesla = 'tesla-model-y-bakhjulsdrift';
    assert(find('[data-do=choose-variant][data-id="'+volvo+'"]').textContent.includes('WLTP'),'Variantlisten må vise rekkevidde');
    action('choose-variant',volvo);
    action('favorite',volvo);
    action('compare-toggle',volvo);
    action('back');

    await search('Kia EV3');
    action('save-search');
    await compare('Kia EV3',kia);
    action('back');
    await compare('Tesla Model Y',tesla);
    tab('compare');
    const selected = [...document.querySelectorAll('.compare-picks [data-do=detail]')].map(button=>button.dataset.id);
    assert(selected.length===3 && [volvo,kia,tesla].every(id=>selected.includes(id)),'Sammenligningen mistet en variant');
    find('h2#compare-highlights-title');
    click('#compare-specs summary');
    const all = document.querySelectorAll('.compare-metric').length;
    click('#only-differences');
    assert(document.querySelectorAll('.compare-metric').length < all,'Forskjellsfilteret må skjule like tall');
    action('compare-section','garage');
    input('#garage-form [name=length]','440');
    click('#garage-form button[type=submit]');
    assert(/klaring|for lite/.test(find('#garage-result').textContent),'Garasjesjekken må bruke lengde alene');
    action('compare-section','winter');
    assert(document.querySelectorAll('section[aria-label=Vintertest] h2').length===3,'Vintervisningen mistet en bil');
    action('cost');
    assert(document.querySelectorAll('#cost-result .cost-card').length===3,'Eierkostnad mistet en bil');
    assert(!find('#cost-editor').open,'Kostnad skal vises før innstillingene');
    assert(find('.scenario-grid').textContent.includes('Forsiktig'),'Tre kostnadsscenarioer mangler');
    action('cost-adjust');
    input('#cost-form [name=years]','7');
    tab('saved');
    action('saved-section','searches');
    assert(find('.saved-searches').textContent.includes('Kia EV3'),'Lagret søk må vises ved første fanevalg');
    tab('compare');
    assert(find('#cost-form [name=years]').value==='7','Kalkulatorutkastet ble borte ved fanebytte');
    click('#cost-form button[type=submit]');
    assert(find('#cost-announcement').textContent.includes('lagret'),'Beregningen må kunne lagres');
    tab('saved');
    action('saved-section','cars');
    action('drive',volvo);
    input('#drive-form [name=note]','Prøv barnevogn.');
    click('#drive-form button[type=submit]');
    action('drive',volvo);
    action('quotes',volvo);
    for (const [dealer,price] of [['Sentrum','339000'],['Vest','350000']]) {
      click('[data-do=edit-quote]:not([data-quote])');
      input('#quote-form [name=dealer]',dealer);
      input('#quote-form [name=price]',price);
      input('#quote-form [name=tires]','included');
      click('#quote-form button[type=submit]');
    }
    assert(document.querySelectorAll('.quote-card').length===2,'Tilbud skal vises på samme variant');
    assert(find('.quote-card').textContent.includes('Sentrum'),'Forhandleren skal vises');
    action('cost',volvo);
    assert(find('.scenario-grid').textContent.includes('kr'),'Tilbudet må kunne brukes i regnestykket');
    action('cost-adjust');
    input('#cost-form [name=years]','8');
    tab('home');
    find('[data-do=resume-draft]');
    action('resume-draft');
    assert(find('#cost-form [name=years]').value==='8','Forsiden åpnet ikke kladden');
    tab('home');

    window.bilGuideRoute('https://bilkjopsguiden.no/biler/'+volvo+'/');
    assert(find('main').dataset.view==='detail','Delingslenken åpnet ikke riktig bil');
    window.bilGuideRoute('https://bilkjopsguiden.no/sammenlign/?biler='+volvo+','+kia);
    assert(find('h1').textContent==='Delt sammenligning','Delingslenken åpnet ikke sammenligningen');
    action('leave-shared');
    assert(document.querySelectorAll('.compare-picks li').length===3,'Lenken endret den lokale sammenligningen');

    tab('search');
    action('back');
    await search('Audi');
    const searchScroll = () => document.getElementById('search-pane') ?? document.scrollingElement;
    searchScroll().scrollTop = 400;
    const y = searchScroll().scrollTop;
    assert(y>50,'Testen trenger en søkeliste som kan rulles');
    tab('home');
    find('.resume-choice');
    tab('search');
    assert(Math.abs(searchScroll().scrollTop-y)<25,'Søkelisten mistet rulleposisjonen');
    summary.textContent = 'iOS kjøpsflyt besto';
  } catch (error) {
    summary.textContent = 'iOS kjøpsflyt feilet · ' + error.message;
  }
  document.getElementById('screen').prepend(summary);
  window.scrollTo(0,0);
})();
"""#

final class PurchaseScenario: XCTestCase {
    func testPurchaseFlowInNativeWebKit() {
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = purchaseScenario
        app.launch()
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "iOS kjøpsflyt")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 60), "iOS-scenarioet meldte ingen status")
        XCTAssertEqual(result.label, "iOS kjøpsflyt besto")
        app.terminate()
        app.launchArguments = ["--verify-purchase-flow"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = """
        (async () => {
          for (let i = 0; i < 100 && !document.querySelector('#home-search'); i++) {
            await new Promise(resolve => setTimeout(resolve, 50));
          }
          document.querySelector('[data-do=resume-draft]')?.click();
          const result = document.createElement('p');
          result.textContent = document.querySelector('#cost-form [name=years]')?.value === '8'
            ? 'Kladd overlevde omstart' : 'Kladd manglet etter omstart';
          document.querySelector('main').prepend(result);
        })();
        """
        app.launch()
        XCTAssertTrue(app.staticTexts["Kladd overlevde omstart"].waitForExistence(timeout: 30))
    }
}
