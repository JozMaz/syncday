import XCTest

/// Pro can recolour the Home Screen icon from Settings.
final class AppIconUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    @MainActor
    func testChoosingColoursChangesTheHomeScreenIcon() throws {
        let app = XCUIApplication()
        app.launchEnvironment = [
            "SYNCDAY_DEMO": "1", "SYNCDAY_FORCE_PRO": "1", "SYNCDAY_DEMO_TAB": "settings", "SYNCDAY_DEMO_SCROLL": "middle",
        ]
        app.launch()

        let row = app.buttons["App icon"]
        XCTAssertTrue(row.waitForExistence(timeout: 15))
        row.tap()
        let orange = app.buttons["Orange"]
        XCTAssertTrue(orange.waitForExistence(timeout: 5))
        orange.tap()
        acceptIconAlert()
        app.buttons["Mint"].tap()
        acceptIconAlert()
        XCTAssertTrue(app.buttons["Mint"].isSelected)
        keep(app, "1-orange-mint")

        app.buttons["Blue"].tap()
        acceptIconAlert()
        app.buttons["Same as background"].tap()
        acceptIconAlert()
        XCTAssertTrue(app.buttons["Blue"].isSelected)
    }

    /// iOS says the icon changed in an alert of its own, from SpringBoard.
    @MainActor
    private func acceptIconAlert() {
        let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
        let ok = springboard.alerts.buttons.firstMatch
        if ok.waitForExistence(timeout: 4) { ok.tap() }
    }

    private func keep(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
