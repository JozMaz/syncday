import XCTest

/// Swiping the Today screen sideways between days, on demo data opened on
/// tomorrow so the middle of the screen holds the day's plans.
final class DaySwipeUITests: XCTestCase {
    private var app: XCUIApplication!

    override func setUp() {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launchEnvironment = [
            "SYNCDAY_DEMO": "1", "SYNCDAY_FORCE_PRO": "1", "SYNCDAY_DEMO_DAY": "1", "SYNCDAY_DEMO_SCHEME": "light",
        ]
        app.launchArguments = ["-AppleLanguages", "(en)", "-AppleLocale", "en_GB"]
        app.launch()
        XCTAssertTrue(title(1).waitForExistence(timeout: 20))
    }

    /// From a very fast flick, recognised as it ends, to an unhurried one.
    @MainActor
    func testAShortFlickAtAnySpeedMovesOn() {
        for (days, velocity) in [(2, 2500.0), (3, 1500.0), (4, 900.0)] {
            flick(from: 0.7, to: 0.45, velocity: velocity)
            XCTAssertTrue(title(days).waitForExistence(timeout: 3), "a flick at \(Int(velocity)) pt/s")
        }
    }

    @MainActor
    func testSwipingSidewaysStepsThroughDays() {
        drag(from: 0.85, to: 0.15)
        XCTAssertTrue(title(2).waitForExistence(timeout: 3))
        keep("1-next-by-drag")

        flick(from: 0.7, to: 0.45)
        XCTAssertTrue(title(3).waitForExistence(timeout: 3))

        drag(from: 0.15, to: 0.85)
        XCTAssertTrue(title(2).waitForExistence(timeout: 3))
        flick(from: 0.3, to: 0.55)
        XCTAssertTrue(title(1).waitForExistence(timeout: 3))
        drag(from: 0.15, to: 0.85)
        XCTAssertTrue(title(0).waitForExistence(timeout: 3))
        keep("2-back-on-today")
    }

    @MainActor
    func testAShortSlowDragSettlesBack() {
        drag(from: 0.6, to: 0.45, velocity: 150)
        sleep(1)
        XCTAssertTrue(title(1).exists)
        keep("3-settled-back")
    }

    @MainActor
    func testScrollingStaysAScrollEvenSlightlyAslant() {
        let window = app.windows.firstMatch
        window.coordinate(withNormalizedOffset: CGVector(dx: 0.55, dy: 0.85))
            .press(forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.45, dy: 0.3)))
        sleep(1)
        XCTAssertTrue(title(1).exists)
        keep("4-scrolled")
        window.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.3))
            .press(forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.9)))
        sleep(1)
        XCTAssertTrue(title(1).exists)
        drag(from: 0.85, to: 0.15)
        XCTAssertTrue(title(2).waitForExistence(timeout: 3))
    }

    @MainActor
    func testTheWeekStripStillPagesWholeWeeks() {
        // The selected day of the week, "T, 29"; the scope above has a selected chip too.
        let selected = app.buttons.matching(NSPredicate(format: "selected == true AND label MATCHES %@", "^[A-Z], [0-9]+$")).firstMatch
        XCTAssertTrue(selected.waitForExistence(timeout: 5))
        let window = app.windows.firstMatch
        let y = selected.frame.midY / window.frame.height
        window.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: y))
            .press(forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.15, dy: y)))
        XCTAssertTrue(title(8).waitForExistence(timeout: 3))
        keep("5-next-week")
    }

    @MainActor
    func testTappingADayInTheWeekStillPicksIt() {
        let next = app.buttons.matching(NSPredicate(format: "label MATCHES %@", "^[A-Z], \(dayNumber(2))$")).firstMatch
        XCTAssertTrue(next.waitForExistence(timeout: 5))
        next.tap()
        XCTAssertTrue(title(2).waitForExistence(timeout: 3))
    }

    /// The longest day names in each language, shrunk into the bar by scrolling.
    @MainActor
    func testTheDayNameFitsTheBarOnceScrolled() {
        for (language, locale, days) in [("en", "en_GB", 2), ("cs", "cs_CZ", 3), ("pl", "pl_PL", 3)] {
            app.terminate()
            app.launchEnvironment["SYNCDAY_DEMO_DAY"] = "\(days)"
            app.launchArguments = ["-AppleLanguages", "(\(language))", "-AppleLocale", locale]
            app.launch()
            XCTAssertTrue(title(days, language: language).waitForExistence(timeout: 20))
            let window = app.windows.firstMatch
            window.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.85))
                .press(forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.35)))
            sleep(1)
            keep("6-scrolled-\(language)")
        }
    }

    /// A new account's days are empty: the blank space under the message swipes too.
    @MainActor
    func testAnEmptyDaySwipesFromItsBlankSpace() {
        app.terminate()
        app.launchEnvironment["SYNCDAY_DEMO_DAY"] = "-60"
        app.launch()
        XCTAssertTrue(title(-60).waitForExistence(timeout: 20))
        for y in [0.55, 0.9] {
            let window = app.windows.firstMatch
            window.coordinate(withNormalizedOffset: CGVector(dx: 0.15, dy: y)).press(
                forDuration: 0.05, thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: y)),
                withVelocity: 600, thenHoldForDuration: 0
            )
        }
        XCTAssertTrue(title(-62).waitForExistence(timeout: 3))
        keep("7-empty-day")
    }

    /// Holds the finger halfway for a few seconds, so a screenshot taken from
    /// the Mac meanwhile shows the day pulled aside, then lets go.
    @MainActor
    func testHoldingHalfwayThenLettingGoMovesOn() {
        let window = app.windows.firstMatch
        window.coordinate(withNormalizedOffset: CGVector(dx: 0.85, dy: 0.72)).press(
            forDuration: 0.05,
            thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: 0.4, dy: 0.72)),
            withVelocity: 300,
            thenHoldForDuration: 5
        )
        XCTAssertTrue(title(2).waitForExistence(timeout: 3))
    }

    // MARK: - Helpers

    private func drag(from start: CGFloat, to end: CGFloat, velocity: XCUIGestureVelocity = 600) {
        let window = app.windows.firstMatch
        window.coordinate(withNormalizedOffset: CGVector(dx: start, dy: 0.72)).press(
            forDuration: 0.05,
            thenDragTo: window.coordinate(withNormalizedOffset: CGVector(dx: end, dy: 0.72)),
            withVelocity: velocity,
            thenHoldForDuration: 0
        )
    }

    private func flick(from start: CGFloat, to end: CGFloat, velocity: Double = 2500) {
        drag(from: start, to: end, velocity: XCUIGestureVelocity(rawValue: velocity))
    }

    /// The navigation bar titled for `days` from today, as Today shows it.
    private func title(_ days: Int, language: String = "en") -> XCUIElement {
        guard days != 0 else { return app.navigationBars["Today"] }
        let date = Calendar.current.date(byAdding: .day, value: days, to: .now)!
        let text = date.formatted(.dateTime.weekday(.wide).month(.abbreviated).day().locale(Locale(identifier: language)))
        return app.navigationBars[text]
    }

    private func dayNumber(_ days: Int) -> Int {
        Calendar.current.component(.day, from: Calendar.current.date(byAdding: .day, value: days, to: .now)!)
    }

    private func keep(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }
}
