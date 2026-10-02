/// The lead times Apple Calendar offers, in the same order.
public let reminderOffsetLadder: [Int] = [0, -1, -2, -5, -10, -15, -30, -60, -120, -1440, -2880, -10080]

private let minutesPerHour = 60
private let minutesPerWeek = 10080

private func plural(_ count: Int, _ unit: String) -> String {
    "\(count) \(unit)\(count == 1 ? "" : "s")"
}

/// "At time", "5m", "2h", "1 day", "1 week": the compact name for a lead time.
public func formatReminderOffset(_ offsetMin: Int) -> String {
    if offsetMin == 0 { return "At time" }
    let minutes = abs(offsetMin)
    if minutes % minutesPerWeek == 0 { return plural(minutes / minutesPerWeek, "week") }
    if minutes % minutesPerDay == 0 { return plural(minutes / minutesPerDay, "day") }
    if minutes % minutesPerHour == 0 { return "\(minutes / minutesPerHour)h" }
    return "\(minutes)m"
}

/// The ladder plus anything already chosen, latest lead time first, so a value
/// set elsewhere still shows up to be turned off.
public func visibleReminderOffsets(_ selected: [Int]) -> [Int] {
    Set(reminderOffsetLadder + selected).sorted(by: >)
}
