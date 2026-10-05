import Testing
@testable import SyncdayCore

struct PeriodTests {
    @Test func coversASingleDay() {
        let range = DateRange(.day, around: "2026-08-24")
        #expect(range == DateRange(from: "2026-08-24", to: "2026-08-24"))
        #expect(range.dayCount == 1)
    }

    @Test func coversMondayToSundayForAWeek() {
        let range = DateRange(.week, around: "2026-08-27")
        #expect(range == DateRange(from: "2026-08-24", to: "2026-08-30"))
        #expect(range.dayCount == 7)
    }

    @Test func coversAWholeCalendarMonth() {
        let range = DateRange(.month, around: "2026-08-15")
        #expect(range == DateRange(from: "2026-08-01", to: "2026-08-31"))
        #expect(range.dayCount == 31)
    }

    @Test func handlesAShortMonth() {
        let range = DateRange(.month, around: "2026-02-10")
        #expect(range == DateRange(from: "2026-02-01", to: "2026-02-28"))
        #expect(range.dayCount == 28)
    }

    @Test func handlesALeapFebruary() {
        #expect(DateRange(.month, around: "2028-02-10").to == "2028-02-29")
    }

    @Test func keepsDecemberInItsOwnYear() {
        let range = DateRange(.month, around: "2026-12-05")
        #expect(range == DateRange(from: "2026-12-01", to: "2026-12-31"))
        #expect(range.dayCount == 31)
    }

    @Test func listsEveryDateInOrder() {
        let dates = DateRange(.week, around: "2026-08-26").dates
        #expect(dates.count == 7)
        #expect(dates.first == "2026-08-24")
        #expect(dates.last == "2026-08-30")
    }
}
