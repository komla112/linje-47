import XCTest

final class GuideTests: XCTestCase {
    func testHomeAndNativeNavigation() {
        let app = XCUIApplication()
        app.launchArguments = ["-bilkjopsguide.journey.v1", "{}"]
        app.launch()

        let home = app.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", "passer deg")).firstMatch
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
