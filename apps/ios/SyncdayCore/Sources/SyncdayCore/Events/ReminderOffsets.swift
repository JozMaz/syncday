import Foundation
/// The lead times Apple Calendar offers, in the same order.
public let reminderOffsetLadder: [Int] = [0, -1, -2, -5, -10, -15, -30, -60, -120, -1440, -2880, -10080]

private let minutesPerHour = 60
private let minutesPerWeek = 10080

/// "At time", "5m", "2h", "1 day", "1 week": the compact name for a lead time.
public func formatReminderOffset(_ offsetMin: Int) -> String {
    if offsetMin == 0 { return String(localized: "At time", comment: "A reminder at the moment the event starts or ends") }
    let minutes = abs(offsetMin)
    if minutes % minutesPerWeek == 0 {
        let weeks = minutes / minutesPerWeek
        return weeks == 1
            ? String(localized: "1 week", comment: "A reminder lead time")
            : String(localized: "\(weeks) weeks", comment: "A reminder lead time")
    }
    if minutes % minutesPerDay == 0 {
        let days = minutes / minutesPerDay
        return days == 1
            ? String(localized: "1 day", comment: "A reminder lead time")
            : String(localized: "\(days) days", comment: "A reminder lead time")
    }
    if minutes % minutesPerHour == 0 {
        return String(localized: "\(minutes / minutesPerHour)h", comment: "A duration in whole hours, compact, e.g. 2h")
    }
    return String(localized: "\(minutes)m", comment: "A duration in minutes, compact, e.g. 45m")
}

/// The ladder plus anything already chosen, latest lead time first, so a value
/// set elsewhere still shows up to be turned off.
public func visibleReminderOffsets(_ selected: [Int]) -> [Int] {
    Set(reminderOffsetLadder + selected).sorted(by: >)
}
