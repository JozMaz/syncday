#if DEBUG
import SyncdayCore
import Foundation

/// Demo mode cannot reach EventKit, so `SYNCDAY_DEMO_CALENDAR=on` stands in a
/// few sample calendars and today's events, and `offer` shows the one-time
/// offer in Today. Without it the offer counts as answered, so other demo
/// screens stay as they were.
enum DemoCalendar {
    static var mode: String? { DemoMode.isOn ? DemoMode.value("SYNCDAY_DEMO_CALENDAR") : nil }
    static var isOn: Bool { mode == "on" }
    /// Set once the offer is taken in demo mode, standing in for iOS's yes.
    static var granted = false

    private static let calendars: [(id: String, title: String, account: String, color: String)] = [
        ("work", "Work", "iCloud", "#0A84FF"),
        ("home", "Personal", "iCloud", "#FF9F0A"),
        ("birthdays", "Birthdays", "Other", "#8E8E93"),
    ]

    static func choices(hidden: Set<String>) -> [CalendarFeed.Choice] {
        calendars.map { CalendarFeed.Choice(id: $0.id, title: $0.title, account: $0.account, colorHex: $0.color, isShown: !hidden.contains($0.id), isExtra: $0.id == "birthdays") }
    }

    static func day(_ date: LocalDate, hidden: Set<String>) -> CalendarFeed.Day {
        let zone = TimeZone.current
        let timed: [(String, String, Minutes, Minutes)] = [("work", "Client call", 600, 645), ("home", "Dentist", 990, 1035)]
        var day = CalendarFeed.Day()
        for (calendarId, title, start, end) in timed where !hidden.contains(calendarId) {
            let calendar = calendars.first { $0.id == calendarId }!
            if let block = calendarBlock(
                id: title, title: title, calendarName: calendar.title, colorHex: calendar.color,
                start: toInstant(date, start, in: zone), end: toInstant(date, end, in: zone), isAllDay: false, on: date, in: zone
            ) { day.timed.append(block) }
        }
        if !hidden.contains("birthdays") {
            day.allDay.append(CalendarAllDay(
                id: "birthday", title: "Emma's birthday", calendarName: "Birthdays", colorHex: "#8E8E93",
                startsAt: toInstant(date, 0, in: zone), isBirthday: true
            ))
        }
        if !hidden.contains("home") {
            day.allDay.append(CalendarAllDay(
                id: "trip", title: "Cottage weekend", calendarName: "Personal", colorHex: "#FF9F0A", startsAt: toInstant(date, 0, in: zone)
            ))
        }
        return day
    }
}
#endif
