import Foundation
import Testing
@testable import SyncdayCore

struct CalendarBlockTests {
    private let zone = TimeZone(identifier: "Europe/Prague")!

    private func at(_ date: LocalDate, _ minute: Minutes) -> Date {
        toInstant(date, minute, in: zone)
    }

    private func block(_ start: Date, _ end: Date, allDay: Bool = false, on date: LocalDate = "2026-10-13") -> CalendarBlock? {
        calendarBlock(
            id: "e1", title: "Dentist", calendarName: "Home", colorHex: "#FF9500", start: start, end: end, isAllDay: allDay,
            on: date, in: zone
        )
    }

    @Test func placesAnEventInsideTheDay() throws {
        let found = try #require(block(at("2026-10-13", 600), at("2026-10-13", 645)))
        #expect(found.startMinute == 600)
        #expect(found.endMinute == 645)
        #expect(found.id == "e1@2026-10-13")
    }

    @Test func cutsAnEventThatRunsPastMidnightToEachDay() throws {
        let start = at("2026-10-13", 23 * 60), end = at("2026-10-14", 60)
        #expect(try #require(block(start, end)).endMinute == minutesPerDay)
        let next = try #require(block(start, end, on: "2026-10-14"))
        #expect(next.startMinute == 0)
        #expect(next.endMinute == 60)
    }

    @Test func leavesOutAllDayEventsAndOtherDays() {
        #expect(block(at("2026-10-13", 0), at("2026-10-14", 0), allDay: true) == nil)
        #expect(block(at("2026-10-12", 600), at("2026-10-12", 660)) == nil)
    }

    @Test func aMeetingIsNotOfferedAsFreeTime() throws {
        let morning = makeRule(startMinute: 480, durationMin: 60, startDate: "2026-10-13")
        let evening = makeRule(startMinute: 720, durationMin: 60, startDate: "2026-10-13")
        let segments = segmentsForDay(expandDay([morning, evening], [], on: "2026-10-13"), "2026-10-13")
        let meeting = try #require(block(at("2026-10-13", 540), at("2026-10-13", 720)))

        let items = buildDayTimeline(segments, calendar: [meeting])
        #expect(!items.contains { if case .gap = $0 { true } else { false } })
        #expect(items.map(\.startMinute) == [480, 540, 720])
    }

    @Test func keepsAllDayEventsForTheDaysTheyCover() {
        let start = at("2026-10-13", 0), end = at("2026-10-14", 0).addingTimeInterval(-1)
        let birthday = { (date: LocalDate) in
            calendarAllDay(
                id: "b1", title: "Anna's birthday", calendarName: "Birthdays", colorHex: "#8E8E93", start: start, end: end,
                isAllDay: true, isBirthday: true, on: date, in: self.zone
            )
        }
        #expect(birthday("2026-10-13")?.title == "Anna's birthday")
        #expect(birthday("2026-10-13")?.isBirthday == true)
        #expect(birthday("2026-10-14") == nil)
        #expect(birthday("2026-10-12") == nil)
        #expect(calendarAllDay(
            id: "e1", title: "Dentist", calendarName: "Home", colorHex: "#FF9500", start: at("2026-10-13", 600),
            end: at("2026-10-13", 660), isAllDay: false, on: "2026-10-13", in: zone
        ) == nil)
    }
}
