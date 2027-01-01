import XCTest

final class GuideTests: XCTestCase {
    @MainActor
    func testVoiceOverReadsTwoSearchResults() throws {
        guard #available(iOS 27.0, *) else { throw XCTSkip("VoiceOver-automatisering krever iOS 27") }
        let app = XCUIApplication()
        app.launchArguments = ["--verify-purchase-flow", "-bilkjopsguide.journey.v1", "{}"]
        app.launchEnvironment["BILGUIDE_IOS_UI_SCENARIO"] = """
        (async () => {
          for (let i=0;i<250 && !document.querySelector('#home-search');i++) {
            await new Promise(resolve=>setTimeout(resolve,50));
          }
          const home = document.querySelector('#home-search');
          if (!home) return;
          home.querySelector('[name=q]').value = 'Volvo EX30';
          home.requestSubmit();
          document.querySelector('[data-do=result-layout][data-id=list]').click();
          document.querySelector('#filter-toggle').click();
          const show = document.querySelector('#filter-form [name=show]');
          show.value = 'variants';
          show.dispatchEvent(new Event('change',{bubbles:true}));
          document.querySelector('#apply-filters').click();
        })();
        """
        app.launch()
        let result = app.descendants(matching: .any).matching(NSPredicate(
            format: "label CONTAINS[c] %@ AND label CONTAINS[c] %@ AND label CONTAINS[c] %@",
            "Volvo EX30", "P5 Core", "kr"
        )).firstMatch
        guard result.waitForExistence(timeout: 35) else {
            return XCTFail("Trefflisten må eksponere Volvo EX30 P5 Core med pris")
        }

        let voiceOver = XCUIDevice.shared.voiceOverService
        let wasEnabled = voiceOver.isEnabled
        if !wasEnabled { try voiceOver.enable() }
        defer { if !wasEnabled { try? voiceOver.disable() } }

        func findSpeech(where matches: (String) -> Bool) throws -> String {
            for _ in 0..<32 {
                let utterance = try voiceOver.moveForward().utterance
                if matches(utterance.lowercased()) { return utterance }
            }
            XCTFail("VoiceOver fant ikke neste forventede kontroll i trefflisten")
            return ""
        }
        func pricedCar(_ utterance: String, variant: String) -> Bool {
            utterance.contains("volvo") && utterance.contains(variant) &&
                (utterance.contains("kr") || utterance.contains("krone"))
        }
        let first = try findSpeech { pricedCar($0, variant: "core") }
        let save = try findSpeech { $0.contains("lagre") && $0.contains("volvo") }
        let second = try findSpeech { pricedCar($0, variant: "long range plus") }
        XCTAssertFalse(first.isEmpty)
        XCTAssertFalse(save.isEmpty)
        XCTAssertFalse(second.isEmpty)
        let speech = XCTAttachment(string: [first, save, second].joined(separator: "\n"))
        speech.name = "VoiceOver leste opp to ulike varianter og prisene"
        speech.lifetime = .keepAlways
        add(speech)
    }

    func testHomeAndNativeNavigation() {
        let app = XCUIApplication()
        app.launchArguments = ["-bilkjopsguide.journey.v1", "{}"]
        app.launch()

        let home = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@", "Søk etter merke eller modell")).firstMatch
        XCTAssertTrue(home.waitForExistence(timeout: 25))
        let screenshot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        screenshot.name = "01-oversikt"
        screenshot.lifetime = .keepAlways
        add(screenshot)

        let saved = app.buttons["Lagret"].firstMatch
        XCTAssertTrue(saved.waitForExistence(timeout: 10))
        saved.tap()
        let savedSearches = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label BEGINSWITH %@", "Søk (")).firstMatch
        XCTAssertTrue(savedSearches.waitForExistence(timeout: 20))
        let empty = savedSearches.label.contains("(0)")
        savedSearches.tap()
        if empty {
            XCTAssertTrue(app.staticTexts["Ingen lagrede søk"].waitForExistence(timeout: 20))
        } else {
            XCTAssertTrue(app.descendants(matching: .any).matching(
                NSPredicate(format: "label BEGINSWITH %@", "Fjern søk ")).firstMatch.waitForExistence(timeout: 20))
        }
    }
}
