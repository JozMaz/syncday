import Foundation

private func calendar(in timeZone: TimeZone) -> Calendar {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = timeZone
    return calendar
}

/// The one bridge from wall-clock to absolute time, used only when handing a
/// moment to the OS notification scheduler.
///
/// Ambiguous times (the hour repeated on a fall-back day) resolve to the earlier
/// instant; times erased by a spring-forward gap resolve to the moment the clock
/// jumps past them.
public func toInstant(_ date: LocalDate, _ minute: Minutes, in timeZone: TimeZone) -> Date {
    let calendar = calendar(in: timeZone)
    let day = date.adding(days: floorDiv(minute, minutesPerDay))
    let minuteOfDay = normalizeMinute(minute)
    let noon = calendar.date(from: DateComponents(year: day.year, month: day.month, day: day.day, hour: 12))!
    return calendar.date(
        bySettingHour: minuteOfDay / 60,
        minute: minuteOfDay % 60,
        second: 0,
        of: calendar.startOfDay(for: noon),
        matchingPolicy: .nextTime,
        repeatedTimePolicy: .first,
        direction: .forward
    )!
}

public func today(in timeZone: TimeZone, now: Date = .now) -> LocalDate {
    let parts = calendar(in: timeZone).dateComponents([.year, .month, .day], from: now)
    return LocalDate(year: parts.year!, month: parts.month!, day: parts.day!)!
}

public func minuteOfDay(in timeZone: TimeZone, now: Date = .now) -> Minutes {
    let parts = calendar(in: timeZone).dateComponents([.hour, .minute], from: now)
    return parts.hour! * 60 + parts.minute!
}
