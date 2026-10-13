import XCTest

/// The event pinned to the Lock Screen from the Now card comes down once it is
/// marked done, and stays down when the mark is taken back.
final class LockScreenTimerUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    @MainActor
    func testMarkingThePinnedEventDoneTakesItsTimerOffTheLockScreen() throws {
        let app = XCUIApplication()
        app.launchEnvironment = ["SYNCDAY_DEMO": "1", "SYNCDAY_FORCE_PRO": "1", "SYNCDAY_DEMO_MINUTE": "600"]
        app.launch()

        let pin = app.buttons["On Lock Screen"]
        XCTAssertTrue(pin.waitForExistence(timeout: 15))
        XCTAssertFalse(pin.isSelected)
        pin.tap()
        XCTAssertTrue(waitFor(pin, selected: true))
        keep(app, "1-pinned")

        let done = app.buttons["Done"].firstMatch
        done.tap()
        XCTAssertTrue(waitFor(pin, selected: false))
        keep(app, "2-done")

        done.tap()
        XCTAssertTrue(pin.waitForExistence(timeout: 5))
        XCTAssertFalse(pin.isSelected)
    }

    @MainActor
    private func waitFor(_ element: XCUIElement, selected: Bool) -> Bool {
        let expectation = XCTNSPredicateExpectation(predicate: NSPredicate(format: "isSelected == %@", NSNumber(value: selected)), object: element)
        return XCTWaiter.wait(for: [expectation], timeout: 5) == .completed
    }

    private func keep(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
