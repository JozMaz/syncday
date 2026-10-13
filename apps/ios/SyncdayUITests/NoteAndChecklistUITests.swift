import XCTest

/// Drives the note editor and the checklist the way a person would, on the demo data, keeping a
/// screenshot of each step.
final class NoteAndChecklistUITests: XCTestCase {
    /// The sample's quarterly review is on Thursday of this week, counted from today.
    private static var reviewDay: String {
        let weekday = Calendar(identifier: .gregorian).component(.weekday, from: Date())
        return String(3 - (weekday + 5) % 7)
    }

    override func setUp() {
        continueAfterFailure = false
    }

    @MainActor
    func testListsContinueAndEndAndTheFormattingPanelOpens() throws {
        let app = XCUIApplication()
        app.launchEnvironment = [
            "SYNCDAY_DEMO": "1", "SYNCDAY_DEMO_DAY": Self.reviewDay, "SYNCDAY_DEMO_SHEET": "event:Quarterly review",
            "SYNCDAY_DEMO_SCROLL": "end",
        ]
        app.launch()

        let note = app.textViews.firstMatch
        XCTAssertTrue(note.waitForExistence(timeout: 15))
        note.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.97)).tap()
        let bullets = app.buttons["Bulleted list"]
        XCTAssertTrue(bullets.waitForExistence(timeout: 5))

        note.typeText("\n")
        bullets.tap()
        note.typeText("Email Eva\nBook the room\n")
        keep(app, "1-list-open")
        note.typeText("\nBack to plain text")
        keep(app, "1-list")
        XCTAssertTrue((note.value as? String ?? "").contains("Back to plain text"))

        app.buttons["Format"].tap()
        let title = app.toggles["Title"]
        XCTAssertTrue(title.waitForExistence(timeout: 5))
        keep(app, "2-panel")
        title.tap()
        keep(app, "3-title")
        app.swipeDown(velocity: .fast)
        keep(app, "4-closed")
    }

    @MainActor
    func testSwipingALineRightMakesItASubTaskThatTicksWithItsParent() throws {
        let app = XCUIApplication()
        app.launchEnvironment = [
            "SYNCDAY_DEMO": "1", "SYNCDAY_DEMO_DAY": Self.reviewDay, "SYNCDAY_DEMO_SHEET": "event:Quarterly review",
            "SYNCDAY_DEMO_SCROLL": "end",
        ]
        app.launch()

        let line = app.textFields.matching(NSPredicate(format: "value == %@", "Numbers from finance")).firstMatch
        XCTAssertTrue(line.waitForExistence(timeout: 15))
        app.swipeUp()
        line.swipeRight()
        let indent = app.buttons["Make sub-task"]
        XCTAssertTrue(indent.waitForExistence(timeout: 5))
        indent.tap()
        keep(app, "5-subtask")

        let parent = app.textFields.matching(NSPredicate(format: "value == %@", "Slides")).firstMatch
        parent.coordinate(withNormalizedOffset: CGVector(dx: 0, dy: 0.5)).withOffset(CGVector(dx: -26, dy: 0)).tap()
        sleep(1)
        keep(app, "6-ticked")

        let add = app.textFields["Add item"]
        add.tap()
        add.typeText("Water\n")
        XCTAssertTrue(app.keyboards.firstMatch.exists, "the field stays ready for the next line")
        keep(app, "7-adding")
        add.typeText("\n")
        let closed = expectation(for: NSPredicate(format: "exists == false"), evaluatedWith: app.keyboards.firstMatch)
        wait(for: [closed], timeout: 3)

        add.tap()
        let done = app.buttons["Done adding items"]
        XCTAssertTrue(done.waitForExistence(timeout: 3))
        done.tap()
        let closedAgain = expectation(for: NSPredicate(format: "exists == false"), evaluatedWith: app.keyboards.firstMatch)
        wait(for: [closedAgain], timeout: 3)
        XCTAssertTrue(app.textFields.matching(NSPredicate(format: "value == %@", "Water")).firstMatch.exists)
    }

    @MainActor
    private func keep(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
