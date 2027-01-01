import UIKit
import XCTest

final class TabletScenario: XCTestCase {
    func testSearchScrollSurvivesRotationInBothDirections() throws {
        let size = UIScreen.main.bounds.size
        guard UIDevice.current.userInterfaceIdiom == .pad,
              min(size.width, size.height) < 896, max(size.width, size.height) >= 896 else {
            throw XCTSkip("Krever iPad som skifter mellom én og to kolonner ved rotasjon")
        }
        XCUIDevice.shared.orientation = .landscapeLeft
        defer { XCUIDevice.shared.orientation = .portrait }
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = #"""
        (async () => {
          const waitFor = async (condition,message) => {
            for (let i=0;i<200;i++) {
              if (condition()) return;
              await new Promise(resolve=>setTimeout(resolve,50));
            }
            throw Error(message);
          };
          const pane = () => document.querySelector('#search-pane');
          const status = document.createElement('p');
          status.style.position = 'fixed';
          status.style.top = '0';
          status.style.zIndex = '20';
          document.body.append(status);
          try {
            await waitFor(()=>document.querySelector('#home-search'),'Appen åpnet ikke oversikten');
            const systemText = parseInt(document.documentElement.style.getPropertyValue('--text-size'),10) || 100;
            window.bilGuideTextSize('100');
            document.querySelector('#nav [data-id=search]').click();
            pane().scrollTop = 320;
            if (pane().scrollTop!==320) throw Error('Testen trenger en rullbar treffliste');
            status.textContent = 'Rotasjon · klar i liggende';
            await waitFor(()=>!pane(),'Visningen gikk ikke til én kolonne');
            if (Math.abs(window.scrollY-320)>25) throw Error('Trefflisten flyttet seg til '+window.scrollY+' i stående');
            window.scrollTo(0,220);
            status.textContent = 'Rotasjon · klar i stående';
            await waitFor(pane,'Visningen gikk ikke til to kolonner');
            if (Math.abs(pane().scrollTop-220)>25) throw Error('Trefflisten flyttet seg til '+pane().scrollTop+' i liggende');
            window.bilGuideTextSize('200');
            if (pane()) throw Error('Visningen beholdt to kolonner med 200 % tekst');
            if (Math.abs(window.scrollY-220)>25) throw Error('Trefflisten flyttet seg ved større tekst');
            window.bilGuideTextSize(String(systemText));
            status.textContent = 'Rotasjon · besto begge veier';
          } catch (error) {
            status.textContent = 'Rotasjon feilet · '+error.message;
          }
        })();
        """#
        app.launch()
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Rotasjon")).firstMatch
        guard app.staticTexts["Rotasjon · klar i liggende"].waitForExistence(timeout: 30) else {
            return XCTFail(result.exists ? result.label : "Rotasjonsprøven åpnet ikke trefflisten")
        }
        XCUIDevice.shared.orientation = .portrait
        guard app.staticTexts["Rotasjon · klar i stående"].waitForExistence(timeout: 20) else {
            return XCTFail(result.exists ? result.label : "Mangler status fra stående visning")
        }
        XCUIDevice.shared.orientation = .landscapeLeft
        let finished = NSPredicate(format: "label == %@ OR label BEGINSWITH %@", "Rotasjon · besto begge veier", "Rotasjon feilet")
        expectation(for: finished, evaluatedWith: result)
        waitForExpectations(timeout: 20)
        XCTAssertEqual(result.label, "Rotasjon · besto begge veier")
    }

    func testSearchKeepsListBesideSelectedVariant() throws {
        guard UIDevice.current.userInterfaceIdiom == .pad else { throw XCTSkip("Krever iPad") }
        XCUIDevice.shared.orientation = .landscapeLeft
        defer { XCUIDevice.shared.orientation = .portrait }
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = #"""
        (async () => {
          const settle = () => new Promise(resolve => setTimeout(resolve,50));
          const result = document.createElement('p');
          try {
            for(let i=0;i<100 && !document.querySelector('#home-search');i++) await settle();
            window.bilGuideTextSize('100');
            document.querySelector('#nav [data-id=search]').click();
            const query = document.querySelector('#query');
            query.value = 'Audi';
            query.dispatchEvent(new Event('input',{bubbles:true}));
            query.form.requestSubmit();
            const pane = document.getElementById('search-pane');
            const openVariant = document.querySelector('#result-cards .compact-main');
            pane.scrollTop = 150;
            const y = pane.scrollTop;
            openVariant.click();
            const position = document.getElementById('search-pane').scrollTop;
            if (y === 0) throw Error('Testen trenger en treffliste som kan rulles');
            if (Math.abs(position - y) > 1)
              throw Error('Trefflisten flyttet seg fra ' + y + ' til ' + position);
            if (document.getElementById('query').value !== 'Audi')
              throw Error('Søket ble borte etter variantvalg');
            if (!document.querySelector('#detail-pane h1')?.textContent.includes('Audi'))
              throw Error('Valgt Audi mangler i detaljpanelet');
            const list = document.getElementById('search-pane').getBoundingClientRect();
            const detail = document.getElementById('detail-pane').getBoundingClientRect();
            if (list.right > detail.left || Math.abs(list.top - detail.top) > 1)
              throw Error('Trefflisten og varianten ligger ikke side om side');
            if (document.querySelector('#result-cards [aria-current=true]')?.dataset.id !== openVariant.dataset.id)
              throw Error('Valgt variant er ikke markert i trefflisten');
            const showAs = value => {
              document.querySelector('#filter-toggle').click();
              const form = document.querySelector('#filter-form');
              form.elements.show.value = value;
              form.requestSubmit();
            };
            const modelQuery = document.querySelector('#query');
            modelQuery.value = 'Volvo EX30';
            modelQuery.dispatchEvent(new Event('input',{bubbles:true}));
            modelQuery.form.requestSubmit();
            showAs('models');
            const representative = document.querySelector('#result-cards .compact-main');
            representative.click();
            document.querySelector('#detail-pane [data-do=variants]').click();
            const choice = document.querySelector('.variant-list [data-do=choose-variant]:not([aria-current=true])');
            const variantId = choice.dataset.id;
            choice.click();
            if (document.querySelector('#result-cards [aria-current=true]')?.dataset.id !== representative.dataset.id)
              throw Error('Modellmarkeringen forsvant ved variantbytte');
            showAs('variants');
            if (document.querySelector('#result-cards [aria-current=true]')?.dataset.id !== variantId)
              throw Error('Feil variant er markert i variantlisten');
            result.textContent = 'iPad-visning besto';
          } catch (error) {
            result.textContent = 'iPad-visning feilet · '+error.message;
          }
          document.querySelector('main').prepend(result);
        })();
        """#
        app.launch()
        let result = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "iPad-visning")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 30))
        XCTAssertEqual(result.label, "iPad-visning besto")
    }
}
