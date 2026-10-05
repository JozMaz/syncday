import Foundation
import Testing
@testable import SyncdayCore

struct LocalDateTests {
    @Test func rejectsShapedButImpossibleDates() {
        #expect(LocalDate(parsing: "2026-02-30") == nil)
        #expect(LocalDate(parsing: "2026-13-01") == nil)
        #expect(LocalDate(parsing: "2026-2-28") == nil)
        #expect(LocalDate(parsing: "2026-02-28") != nil)
    }

    @Test func crossesMonthAndYearBoundaries() {
        #expect(LocalDate(parsing: "2026-08-31")!.adding(days: 1) == "2026-09-01")
        #expect(LocalDate(parsing: "2026-01-01")!.adding(days: -1) == "2025-12-31")
        #expect(LocalDate(parsing: "2026-02-28")!.adding(days: 1) == "2026-03-01")
    }

    @Test func isUnaffectedByDaylightSavingTransitions() {
        #expect(LocalDate(parsing: "2026-03-28")!.days(to: "2026-03-30") == 2)
        #expect(LocalDate(parsing: "2026-10-24")!.days(to: "2026-10-26") == 2)
        #expect(LocalDate(parsing: "2026-03-29")!.adding(days: 1) == "2026-03-30")
    }

    @Test func handlesLeapYears() {
        #expect(LocalDate.daysInMonth(year: 2028, month: 2) == 29)
        #expect(LocalDate.daysInMonth(year: 2026, month: 2) == 28)
        #expect(LocalDate(parsing: "2028-02-28")!.adding(days: 1) == "2028-02-29")
    }

    @Test func anchorsWeeksToMonday() {
        #expect(LocalDate(parsing: "2026-08-24")!.startOfIsoWeek == "2026-08-24")
        #expect(LocalDate(parsing: "2026-08-23")!.startOfIsoWeek == "2026-08-17")
        #expect(LocalDate(parsing: "2026-08-23")!.weekday == .sunday)
        #expect(LocalDate(parsing: "2026-08-24")!.weekday == .monday)
        #expect(LocalDate(parsing: "1969-12-31")!.weekday == .wednesday)
    }

    @Test func countsMonthsIgnoringTheDay() {
        #expect(LocalDate(parsing: "2026-01-31")!.months(to: "2026-03-01") == 2)
        #expect(LocalDate(parsing: "2026-12-01")!.months(to: "2027-01-01") == 1)
    }

    @Test func enumeratesInclusiveRanges() {
        #expect(LocalDate(parsing: "2026-08-24")!.dates(through: "2026-08-26") == ["2026-08-24", "2026-08-25", "2026-08-26"])
        #expect(LocalDate(parsing: "2026-08-24")!.dates(through: "2026-08-24").count == 1)
        #expect(LocalDate(parsing: "2026-08-24")!.dates(through: "2026-08-23").isEmpty)
    }

    @Test func roundTripsThroughDayNumbers() {
        var date: LocalDate = "1999-12-25"
        for _ in 0..<20_000 {
            let next = date.adding(days: 1)
            #expect(date.days(to: next) == 1)
            #expect(LocalDate(parsing: next.description) == next)
            date = next
        }
    }

    @Test func encodesAsAPlainString() throws {
        let data = try JSONEncoder().encode(["d": LocalDate(parsing: "2026-08-04")!])
        #expect(String(decoding: data, as: UTF8.self) == #"{"d":"2026-08-04"}"#)
        let decoded = try JSONDecoder().decode([String: LocalDate].self, from: data)
        #expect(decoded["d"] == "2026-08-04")
    }
}
