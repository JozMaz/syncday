import Foundation

/// An event from the iPhone's own calendars as Today draws it: read only,
/// never synced, and already cut to the day it is drawn on.
public struct CalendarBlock: TimeSpan, Identifiable, Hashable, Sendable {
    public var id: String
    public var title: String
    public var calendarName: String
    /// The calendar's own colour, as `#RRGGBB`.
    public var colorHex: String
    public var startMinute: Minutes
    public var endMinute: Minutes
    public var startsAt: Date

    public init(
        id: String, title: String, calendarName: String, colorHex: String, startMinute: Minutes, endMinute: Minutes,
        startsAt: Date
    ) {
        self.id = id
        self.title = title
        self.calendarName = calendarName
        self.colorHex = colorHex
        self.startMinute = startMinute
        self.endMinute = endMinute
        self.startsAt = startsAt
    }
}

/// An event cut to one day. Nil when it misses the day, or lasts all day,
/// which belongs to the day as a whole rather than to its hours.
public func calendarBlock(
    id: String, title: String, calendarName: String, colorHex: String, start: Date, end: Date, isAllDay: Bool,
    on date: LocalDate, in timeZone: TimeZone
) -> CalendarBlock? {
    guard !isAllDay else { return nil }
    let dayStart = toInstant(date, 0, in: timeZone)
    let dayEnd = toInstant(date.adding(days: 1), 0, in: timeZone)
    guard end > dayStart, start < dayEnd else { return nil }
    let startMinute = max(0, Int(start.timeIntervalSince(dayStart) / 60))
    let endMinute = min(minutesPerDay, Int((min(end, dayEnd).timeIntervalSince(dayStart) / 60).rounded(.up)))
    guard endMinute > startMinute else { return nil }
    return CalendarBlock(
        id: "\(id)@\(date)", title: title, calendarName: calendarName, colorHex: colorHex, startMinute: startMinute,
        endMinute: endMinute, startsAt: start
    )
}

/// An all-day event, such as a birthday or a holiday: it belongs to the day as
/// a whole, so Today shows it above the hours and it takes no time from them.
public struct CalendarAllDay: Identifiable, Hashable, Sendable {
    public var id: String
    public var title: String
    public var calendarName: String
    public var colorHex: String
    public var startsAt: Date
    /// From the Birthdays calendar, which is worth marking as such.
    public var isBirthday: Bool

    public init(id: String, title: String, calendarName: String, colorHex: String, startsAt: Date, isBirthday: Bool = false) {
        self.id = id
        self.title = title
        self.calendarName = calendarName
        self.colorHex = colorHex
        self.startsAt = startsAt
        self.isBirthday = isBirthday
    }
}

/// An all-day event on one of the days it covers; nil for one with hours, or
/// one that misses the day.
public func calendarAllDay(
    id: String, title: String, calendarName: String, colorHex: String, start: Date, end: Date, isAllDay: Bool,
    isBirthday: Bool = false, on date: LocalDate, in timeZone: TimeZone
) -> CalendarAllDay? {
    guard isAllDay else { return nil }
    let dayStart = toInstant(date, 0, in: timeZone)
    let dayEnd = toInstant(date.adding(days: 1), 0, in: timeZone)
    guard end > dayStart, start < dayEnd else { return nil }
    return CalendarAllDay(
        id: "\(id)@\(date)", title: title, calendarName: calendarName, colorHex: colorHex, startsAt: start, isBirthday: isBirthday
    )
}
