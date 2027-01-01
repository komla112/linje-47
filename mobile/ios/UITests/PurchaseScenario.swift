import XCTest
import UIKit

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
    assert(document.querySelectorAll('#home-explore img').length===4,'Utforsk biler må vise fire faktiske modellbilder');
    input('#home-query','Volvo EX30');
    find('#home-search').requestSubmit();
    await frame();
    assert(find('#query').value==='Volvo EX30','Søket må følge med fra oversikten');
    click('#result-cards [data-do=detail]');
    action('expand-photo');
    find('#sheet img');
    action('close');
    action('back');
    assert(find('#query').value==='Volvo EX30','Tilbake fra bilen må bevare søkeresultatet');
    assert(find('#top [data-do=back]').textContent.includes('Oversikt'),'Søket må vise retur til oversikten');
    action('back');
    assert(find('#home-query').value==='Volvo EX30','Oversikten må beholde søket');

    action('buyer');
    action('buyer-budget','450000');
    click('#buyer-form button[type=submit]');
    assert(find('#matches').textContent.includes('Innenfor budsjettet'),'Bilvelger må forklare treffet');
    action('buyer-edit');
    assert(find('#buyer-form [name=price]').value==='450000','Redigering må beholde maksprisen');
    if (!find('#buyer-extra').open) click('#buyer-extra summary');
    input('#buyer-form [name=range]','1000');
    click('#buyer-form button[type=submit]');
    assert(find('#buyer-match-count').textContent==='Ingen sikre treff','Testen trenger et for stramt rekkeviddekrav');
    action('buyer-adjust','range');
    assert(find('#buyer-match-count').textContent.includes('passer') &&
      find('.buyer-summary').textContent.match(/450\s000\s*kr/),'Ett justert krav skal gi treff innenfor samme budsjett');

    tab('search');
    await search('Hyundai INSTER Cross');
    click('#result-cards [data-do=detail][data-id=hyundai-inster-long-range-cross]');
    action('expand-photo');
    click('#sheet [data-do=gallery-photo][data-index="1"]');
    assert(find('#gallery-frame').textContent.includes('Baksete') &&
      find('#gallery-frame').textContent.includes('CC BY-SA 4.0'),'Galleriet må vise valgt motiv med lisens');
    action('close');
    action('back');
    action('filters');
    const apply = find('#apply-filters');
    const first = apply.textContent;
    assert(apply.getBoundingClientRect().bottom <= innerHeight,'Filterknappen må være synlig');
    input('#filter-form [name=price]','200000');
    assert(first !== apply.textContent,'Filteret må vise nytt antall treff');
    action('reset-filters');
    assert(first === apply.textContent,'Nullstill må gjenopprette standardvalgene');
    input('#filter-form [name=priceMin]','500000');
    input('#filter-form [name=price]','350000');
    assert(apply.disabled && !find('#filter-error').hidden,'Et ugyldig prisintervall må forklares');
    action('reset-filters');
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
    action('sort');
    action('apply-sort','boot');
    assert(find('#sort-toggle').textContent.includes('Størst bagasjerom'),'Endret sortering må vises på søkesiden');
    action('result-layout','list');
    find('#result-cards .result-list');
    action('result-layout','grid');
    find('#result-cards .result-grid');
    action('sort');
    action('apply-sort','featured');

    await search('Volov EX30');
    action('suggestion','Volvo EX30');
    click('#result-cards [data-do=detail]');
    action('variants');
    assert(find('.variant-group-title').textContent.includes('Treff i søket'),'Variantene må følge søket bilen ble åpnet fra');
    const volvo = 'volvo-ex30-p5-long-range-plus';
    const kia = 'kia-ev3-air-standard-range';
    const tesla = 'tesla-model-y-bakhjulsdrift';
    assert(/WLTP|Rekkevidde|Valgt variant/.test(find('[data-do=choose-variant][data-id="'+volvo+'"]').textContent),'Variantlisten må vise forskjeller fra valgt variant');
    action('choose-variant',volvo);
    assert(document.activeElement?.matches('.variant-select'),'Tastaturfokuset må følge valgt variant');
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
    assert(!find('#compare-all').open,'Forskjellene skal komme først');
    click('#compare-all summary');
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
    const costOrder = () => Array.from(document.querySelectorAll('#cost-form [data-cost-id]'),box=>box.dataset.costId).join(',');
    const comparedOrder = costOrder();
    assert(!find('#cost-editor').open,'Kostnad skal vises før innstillingene');
    const amounts = find('.cost-primary-numbers');
    assert(!find('#cost-result details').open && amounts.querySelectorAll('dd').length===3 &&
      amounts.textContent.includes('Eierkostnad per måned'),'Tre beløp skal være synlige før regnestykket åpnes');
    const beforeTerms = amounts.textContent;
    input('#cost-form [name=termYears]','8');
    await frame();
    assert(find('.cost-primary-numbers').textContent!==beforeTerms,'Endret nedbetalingstid skal beregnes med én gang');
    input('#cost-form [name=depositUnit]','cash');
    input('#cost-form [name=depositCash]','100000');
    input('#cost-form [name=annualKm]','18000');
    await frame();
    assert(find('.cost-primary-numbers').textContent.match(/100\s000\s*kr/),'Kontant egenkapital må brukes i beregningen');
    assert(find('#cost-period').textContent.match(/18\s000\s*km/),'Kjørelengden må oppdateres');
    click('#cost-result details summary');
    assert(find('.scenario-grid').textContent.includes('Forsiktig'),'Tre kostnadsscenarioer mangler');
    action('cost-adjust');
    input('#cost-form [name=years]','7');
    tab('saved');
    action('saved-section','searches');
    assert(find('.saved-searches').textContent.includes('Kia EV3'),'Lagret søk må vises ved første fanevalg');
    tab('compare');
    assert(find('#cost-form [name=years]').value==='7','Kalkulatorutkastet ble borte ved fanebytte');
    tab('home');
    action('resume-draft');
    assert(costOrder()===comparedOrder,'Bilene fikk ny rekkefølge da kladden ble åpnet fra forsiden');
    tab('compare');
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
    @MainActor
    func testSearchFollowsSystemTextSize() {
        let category = UIApplication.shared.preferredContentSizeCategory
        let traits = UITraitCollection(preferredContentSizeCategory: category)
        let baseline: CGFloat = 17
        let size = UIFontMetrics(forTextStyle: .body).scaledValue(for: baseline, compatibleWith: traits)
        let percent = Int((size / baseline * 100).rounded())
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = searchResumeScript(#"""
            const root = document.documentElement;
            const size = () => parseInt(root.style.getPropertyValue('--text-size'),10);
            for (let i=0;i<120 && size()!==\#(percent);i++) await settle();
            check(size()===\#(percent),'Appen fikk '+size()+' % tekst fra iOS');
            click('#nav [data-id=search]');
            await afterLayout();
            check(root.scrollWidth<=root.clientWidth+1,'Søkesiden fikk vannrett rulling');
            click('#filter-toggle');
            await afterLayout();
            const visible = find('#apply-filters').getBoundingClientRect().bottom<=innerHeight;
            click('#sheet [data-do=close]');
            check(visible,'Filterknappen ble skjult');
            return 'Systemets tekststørrelse besto · '+size()+' %';
        """#)
        app.launch()
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Gjenopptak")).firstMatch
        guard result.waitForExistence(timeout: 45) else { return XCTFail("Mangler status fra tekststørrelsesprøven") }
        XCTAssertEqual(result.label, "Gjenopptak · Systemets tekststørrelse besto · \(percent) %")
    }

    func testSearchResumesAfterRestart() {
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = searchResumeScript(#"""
            const logo = find('#top .brand-lockup');
            for (let i=0;i<120 && !logo.complete;i++) await settle();
            check(logo.complete && logo.naturalWidth>0,'Logoen ble ikke lastet fra app-pakken');
            click('#nav [data-id=search]');
            const root = document.documentElement;
            const originalSize = parseInt(root.style.getPropertyValue('--text-size'),10) || 100;
            window.bilGuideTextSize('200');
            await settle();
            check(root.scrollWidth<=root.clientWidth+1,'Søkesiden fikk vannrett rulling med 200 % tekst');
            click('#filter-toggle');
            await settle();
            check(find('#apply-filters').getBoundingClientRect().bottom<=window.innerHeight,'Filterknappen ble skjult med stor tekst');
            click('#sheet [data-do=close]');
            window.bilGuideTextSize(String(originalSize));
            await settle();
            set('#query','Audi');
            click('#filter-toggle');
            click('#filter-extra summary');
            set('#filter-form [name=show]','variants');
            click('#sheet [data-do=close]');
            await settle();
            check(!document.querySelector('[data-do=remove-filter][data-id=show]'),'Ubrukte filtre påvirket trefflisten');
            click('#nav [data-id=home]');
            const shortcut = document.querySelector('[data-do=resume-search]');
            if (shortcut) shortcut.click();
            else click('#nav [data-id=search]');
            click('#filter-toggle');
            check(find('#filter-extra').open && find('#filter-form [name=show]').value==='variants','Avbrutt filterkladd manglet');
            click('#apply-filters');
            click('#sort-toggle');
            click('[data-do=apply-sort][data-id=name]');
            click('#result-cards [data-do=more]');
            check(document.querySelectorAll('#result-cards .compact-main').length>18,'Testen trenger to sider med Audi-varianter');
            await afterLayout();
            scrollBox().scrollTop = 320;
            check(scrollBox().scrollTop===320,'Testen trenger en rullbar treffliste');
            await new Promise(resolve=>setTimeout(resolve,400));
            check(Math.abs(scrollBox().scrollTop-320)<25,'Trefflisten flyttet seg før omstart · '+scrollBox().scrollTop);
            return 'Søk lagret for omstart';
        """#)
        app.launch()
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Gjenopptak")).firstMatch
        guard result.waitForExistence(timeout: 45) else { return XCTFail("Mangler status fra søket før omstart") }
        XCTAssertEqual(result.label, "Gjenopptak · Søk lagret for omstart")
        app.terminate()

        app.launchArguments = ["--verify-purchase-flow"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = searchResumeScript(#"""
            const shortcut = document.querySelector('[data-do=resume-search]');
            if (shortcut) shortcut.click();
            else click('#nav [data-id=search]');
            check(find('#query').value==='Audi','Spørringen ble borte ved omstart');
            check(find('#sort-toggle').textContent.includes('Merke A–Å'),'Sorteringen ble borte ved omstart');
            find('[data-do=remove-filter][data-id=show]');
            check(document.querySelectorAll('#result-cards .compact-main').length>18,'Innlastede treff forsvant ved omstart');
            await afterLayout();
            check(Math.abs(scrollBox().scrollTop-320)<25,'Rulleposisjonen ble borte ved omstart · '+scrollBox().scrollTop);
            click('#nav [data-id=search]');
            check(scrollBox().scrollTop===0,'Aktiv fane gikk ikke til toppen');
            find('[data-do=remove-filter][data-id=show]');
            return 'Søk, filtre og rulleposisjon besto';
        """#)
        app.launch()
        guard result.waitForExistence(timeout: 45) else { return XCTFail("Mangler status fra søket etter omstart") }
        XCTAssertEqual(result.label, "Gjenopptak · Søk, filtre og rulleposisjon besto")
    }

    private func searchResumeScript(_ scenario: String) -> String {
        #"""
        (async () => {
          const settle = () => new Promise(resolve=>setTimeout(resolve,50));
          const afterLayout = () => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const check = (condition,message) => { if (!condition) throw Error(message); };
          const find = selector => {
            const element = document.querySelector(selector);
            check(element,'Mangler '+selector);
            return element;
          };
          const click = selector => find(selector).click();
          const set = (selector,value) => {
            const field = find(selector);
            field.value = value;
            field.dispatchEvent(new Event('input',{bubbles:true}));
          };
          const scrollBox = () => document.getElementById('search-pane') ?? document.scrollingElement;
          const result = document.createElement('p');
          result.style.position = 'fixed';
          result.style.top = '0';
          result.style.left = '0';
          result.style.zIndex = '20';
          result.style.background = 'white';
          result.style.color = 'black';
          result.textContent = 'Søkprøven kjører';
          document.body.append(result);
          try {
            for (let i=0;i<300 && !document.querySelector('#home-search');i++) await settle();
            check(document.querySelector('#home-search'),'Appen åpnet ikke oversikten');
            result.textContent = 'Gjenopptak · '+await (async () => {
              \#(scenario)
            })();
          } catch (error) {
            result.textContent = 'Gjenopptak feilet · '+error.message;
          }
        })();
        """#
    }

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
