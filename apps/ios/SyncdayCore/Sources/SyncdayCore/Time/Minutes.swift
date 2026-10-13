import Foundation
/// Minute of the day. May run below 0 or past 1440 for blocks that cross midnight.
public typealias Minutes = Int
public typealias DurationMinutes = Int

public let minutesPerDay = 1440

/// Floor division, so negative minutes land on the previous day rather than toward zero.
func floorDiv(_ value: Int, _ divisor: Int) -> Int {
    let quotient = value / divisor
    return value % divisor != 0 && (value < 0) != (divisor < 0) ? quotient - 1 : quotient
}

public func normalizeMinute(_ minutes: Minutes) -> Minutes {
    ((minutes % minutesPerDay) + minutesPerDay) % minutesPerDay
}

public func formatMinutes(_ minutes: Minutes) -> String {
    let normalized = normalizeMinute(minutes)
    let hours = normalized / 60
    let mins = normalized % 60
    return "\(hours < 10 ? "0" : "")\(hours):\(mins < 10 ? "0" : "")\(mins)"
}

public func parseMinutes(_ value: String) -> Minutes? {
    let parts = value.split(separator: ":", omittingEmptySubsequences: false)
    guard parts.count == 2, (1...2).contains(parts[0].count), parts[1].count == 2,
          parts.allSatisfy({ $0.allSatisfy { $0.isASCII && $0.isNumber } }),
          let hours = Int(parts[0]), let mins = Int(parts[1]),
          hours <= 23, mins <= 59
    else { return nil }
    return hours * 60 + mins
}

public func formatDuration(_ minutes: DurationMinutes) -> String {
    let total = max(0, minutes)
    let hours = total / 60
    let mins = total % 60
    if hours == 0 { return String(localized: "\(mins)m", comment: "A duration in minutes, compact, e.g. 45m") }
    if mins == 0 { return String(localized: "\(hours)h", comment: "A duration in whole hours, compact, e.g. 2h") }
    return String(localized: "\(hours)h \(mins)m", comment: "A duration in hours and minutes, compact, e.g. 1h 30m")
}

public func formatRange(_ start: Minutes, _ end: Minutes) -> String {
    "\(formatMinutes(start)) – \(formatMinutes(end))"
}

/// Rounds half up, like JavaScript's `Math.round`, so -2.5 steps become -2.
func jsRound(_ value: Double) -> Int {
    Int((value + 0.5).rounded(.down))
}

public func roundToStep(_ minutes: Minutes, _ step: Int) -> Minutes {
    jsRound(Double(minutes) / Double(step)) * step
}
