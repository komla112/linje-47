import UIKit
import XCTest

final class TabletScenario: XCTestCase {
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
            document.querySelector('#nav [data-id=search]').click();
            const query = document.querySelector('#query');
            query.value = 'Audi';
            query.dispatchEvent(new Event('input',{bubbles:true}));
            await settle();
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
