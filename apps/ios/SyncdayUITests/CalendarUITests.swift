import XCTest

/// The iPhone's calendars in Today, on demo calendars standing in for EventKit:
/// the offer, the events and all-day chips, Settings, and onboarding.
final class CalendarUITests: XCTestCase {
    override func setUp() {
        continueAfterFailure = false
    }

    @MainActor
    func testEventsAndAllDayChipsShowBesidePlansButNotInAGroupsView() throws {
        let app = launch(["SYNCDAY_DEMO_CALENDAR": "on", "SYNCDAY_DEMO_DAY": "1"])

        let birthday = app.buttons["Emma's birthday, all day, Birthdays"]
        XCTAssertTrue(reveal(birthday, in: app))
        keep(app, "1-all-day")
        let call = app.buttons["Client call, 10:00 to 10:45, Work"]
        XCTAssertTrue(reveal(call, in: app))
        keep(app, "2-event")
        XCTAssertTrue(app.buttons["Dentist, 16:30 to 17:15, Personal"].exists)

        app.swipeDown(velocity: .fast)
        app.swipeDown(velocity: .fast)
        app.buttons["Morgan family"].tap()
        XCTAssertTrue(call.waitForNonExistence(timeout: 5))
        XCTAssertFalse(birthday.exists)
        keep(app, "3-group-view")
    }

    @MainActor
    func testTheOfferTurnsCalendarsOnAndGoesAway() throws {
        let app = launch(["SYNCDAY_DEMO_CALENDAR": "offer"])

        let show = app.buttons["calendar-offer-on"]
        XCTAssertTrue(reveal(show, in: app))
        XCTAssertFalse(app.buttons["calendar-event"].exists)
        keep(app, "4-offer")
        show.tap()
        XCTAssertTrue(show.waitForNonExistence(timeout: 5))
        XCTAssertTrue(app.buttons["Emma's birthday, all day, Birthdays"].waitForExistence(timeout: 5))
        keep(app, "5-offer-taken")
    }

    @MainActor
    func testNotNowDismissesTheOfferForGood() throws {
        let app = launch(["SYNCDAY_DEMO_CALENDAR": "offer"])

        let later = app.buttons["calendar-offer-dismiss"]
        XCTAssertTrue(reveal(later, in: app))
        later.tap()
        XCTAssertTrue(app.buttons["calendar-offer-on"].waitForNonExistence(timeout: 5))
        XCTAssertFalse(app.buttons["calendar-event"].exists)
    }

    @MainActor
    func testHidingACalendarInSettingsTakesItsEventsOutOfToday() throws {
        let app = launch(["SYNCDAY_DEMO_CALENDAR": "on", "SYNCDAY_DEMO_TAB": "settings", "SYNCDAY_DEMO_DAY": "1"])

        let toggle = app.switches["calendar-toggle"]
        XCTAssertTrue(reveal(toggle, in: app))
        XCTAssertEqual(toggle.value as? String, "1")
        let calendars = app.buttons["Calendars, 3 of 3"]
        XCTAssertTrue(calendars.waitForExistence(timeout: 5))
        keep(app, "6-settings")
        calendars.tap()

        let work = app.buttons["calendar-choice-Work"]
        XCTAssertTrue(work.waitForExistence(timeout: 5))
        work.tap()
        keep(app, "7-choices")
        app.navigationBars.buttons.firstMatch.tap()
        XCTAssertTrue(app.buttons["Calendars, 2 of 3"].waitForExistence(timeout: 5))

        tab("Today", in: app).tap()
        XCTAssertTrue(reveal(app.buttons["Dentist, 16:30 to 17:15, Personal"], in: app))
        XCTAssertFalse(app.buttons["Client call, 10:00 to 10:45, Work"].exists)

        tab("Settings", in: app).tap()
        XCTAssertTrue(reveal(toggle, in: app))
        toggle.switches.firstMatch.tap()
        XCTAssertTrue(app.buttons["Calendars, 2 of 3"].waitForNonExistence(timeout: 5))
        tab("Today", in: app).tap()
        XCTAssertFalse(app.buttons["Dentist, 16:30 to 17:15, Personal"].waitForExistence(timeout: 3))
    }

    @MainActor
    func testOnboardingAsksThenLetsCalendarsBeChosen() throws {
        let app = launch(["SYNCDAY_DEMO_ROUTE": "calendar:family"])

        XCTAssertTrue(app.staticTexts["Bring in your calendar?"].waitForExistence(timeout: 15))
        keep(app, "8-onboarding")
        app.buttons["calendar-onboarding-on"].tap()
        XCTAssertTrue(app.staticTexts["Choose your calendars"].waitForExistence(timeout: 5))
        XCTAssertTrue(app.buttons["calendar-choice-Birthdays"].exists)
        keep(app, "9-onboarding-choose")
        app.buttons["Continue"].tap()
        XCTAssertTrue(app.buttons["Maybe later"].waitForExistence(timeout: 5))
    }

    @MainActor
    private func launch(_ environment: [String: String]) -> XCUIApplication {
        let app = XCUIApplication()
        app.launchEnvironment = ["SYNCDAY_DEMO": "1"].merging(environment) { $1 }
        app.launch()
        return app
    }

    /// Tab buttons are identified by their symbol, so they are found by label;
    /// a tab bar collapsed by scrolling is opened first.
    @MainActor
    private func tab(_ label: String, in app: XCUIApplication) -> XCUIElement {
        let target = app.tabBars.buttons.matching(NSPredicate(format: "label == %@", label)).firstMatch
        let collapsed = app.tabBars.buttons.matching(NSPredicate(format: "value == %@", "Collapsed")).firstMatch
        if !target.exists, collapsed.exists {
            collapsed.tap()
            _ = target.waitForExistence(timeout: 3)
        }
        return target
    }

    /// Scrolls down until the element is on screen.
    @MainActor
    @discardableResult
    private func reveal(_ element: XCUIElement, in app: XCUIApplication, swipes: Int = 8) -> Bool {
        _ = element.waitForExistence(timeout: 10)
        for _ in 0..<swipes {
            if element.exists, element.isHittable { return true }
            app.swipeUp(velocity: .slow)
        }
        return element.exists && element.isHittable
    }

    private func keep(_ app: XCUIApplication, _ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
