import XCTest

final class JourneySeven: XCTestCase {
    func testJourneyToolsInWebKit() throws {
        let fixture = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "journey-seven", withExtension: "js"))
        let scenario = try String(contentsOf: fixture, encoding: .utf8)
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = scenario + """

        (async () => {
          const status = document.createElement('p');
          try {
            for(let i=0;i<120 && !document.querySelector('#home-search');i++) {
              await new Promise(resolve=>setTimeout(resolve,100));
            }
            await window.bilGuideVerifySeven();
            status.textContent = 'Kjøpsflyt 7 besto';
          } catch (error) {
            status.textContent = 'Kjøpsflyt 7 feilet · '+error.message;
          }
          document.querySelector('main').prepend(status);
          window.scrollTo(0,0);
        })();
        """
        app.launch()
        let status = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "Kjøpsflyt 7")).firstMatch
        XCTAssertTrue(status.waitForExistence(timeout: 60))
        XCTAssertEqual(status.label, "Kjøpsflyt 7 besto")
    }
}
