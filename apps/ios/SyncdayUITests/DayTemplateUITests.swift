import XCTest

/// Saving a day as a template from Today and laying it onto a day, on demo data.
final class DayTemplateUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    @MainActor
    func testADaySavedAsATemplateCanBeLaidOntoADay() throws {
        let app = XCUIApplication()
        app.launchEnvironment = ["SYNCDAY_DEMO": "1", "SYNCDAY_FORCE_PRO": "1", "SYNCDAY_DEMO_DAY": "1"]
        app.launch()

        let menu = app.buttons["templates-menu"]
        XCTAssertTrue(menu.waitForExistence(timeout: 15))
        menu.tap()
        let useBeforeSaving = app.buttons["Use a template"]
        XCTAssertTrue(useBeforeSaving.waitForExistence(timeout: 5))
        useBeforeSaving.tap()
        XCTAssertTrue(app.staticTexts["No templates yet"].waitForExistence(timeout: 5))
        keep(app, "1-empty")
        app.buttons["Close"].tap()

        menu.tap()
        app.buttons["Save day as template"].tap()
        let name = app.textFields["template-name"]
        XCTAssertTrue(name.waitForExistence(timeout: 5))
        name.tap()
        name.press(forDuration: 1.2)
        if app.menuItems["Select All"].waitForExistence(timeout: 2) { app.menuItems["Select All"].tap() }
        name.typeText("Workday")
        keep(app, "2-save")
        app.buttons["Save"].tap()
        XCTAssertTrue(name.waitForNonExistence(timeout: 5))

        menu.tap()
        app.buttons["Use a template"].tap()
        let template = app.buttons["template-Workday"]
        XCTAssertTrue(template.waitForExistence(timeout: 5))
        keep(app, "3-list")
        template.tap()
        let add = app.buttons["Add plans"]
        XCTAssertTrue(add.waitForExistence(timeout: 5))
        keep(app, "4-confirm")
        add.tap()
        XCTAssertTrue(template.waitForNonExistence(timeout: 5))
        keep(app, "5-applied")
    }

    private func keep(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
