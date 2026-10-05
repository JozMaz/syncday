import Testing
@testable import SyncdayCore

private func day(_ date: LocalDate, _ rules: String...) -> (LocalDate, [DaySegment]) {
    (date, rules.map { makeSegment(ruleId: $0, date: date, occurrenceDate: date) })
}

struct ReviewTests {
    let days = Dictionary(uniqueKeysWithValues: [
        day("2026-09-28", "a", "b"),
        day("2026-09-29", "a", "b", "c"),
        day("2026-09-30", "a"),
    ])
    let marks: MarkIndex = [
        "a:2026-09-28": .done,
        "b:2026-09-28": .skipped,
        "a:2026-09-29": .done,
        "b:2026-09-29": .done,
    ]

    @Test func countsOnlyTheDaysAlreadyReached() {
        let review = reviewPeriod(days: days, marks: marks, focus: [], today: "2026-09-29")
        #expect(review.total == Completion(total: 5, done: 3, missed: 1))
        #expect(review.rate == 0.75)
        #expect(review.days.count == 3)
    }

    @Test func picksTheDayWithTheMostDone() {
        #expect(reviewPeriod(days: days, marks: marks, focus: [], today: "2026-09-30").bestDay?.date == "2026-09-29")
    }

    @Test func addsUpFocusInsideThePeriodOnly() {
        let focus = [
            FocusMinutes(date: "2026-09-28", minutes: 25),
            FocusMinutes(date: "2026-09-29", minutes: 50),
            FocusMinutes(date: "2026-10-01", minutes: 99),
        ]
        #expect(reviewPeriod(days: days, marks: marks, focus: focus, today: "2026-09-30").focusMinutes == 75)
    }

    @Test func hasNoRateBeforeAnythingIsSettled() {
        #expect(reviewPeriod(days: days, marks: [:], focus: [], today: "2026-09-30").rate == nil)
    }
}
