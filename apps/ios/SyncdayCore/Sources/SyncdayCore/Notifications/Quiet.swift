public func inQuietHours(_ minute: Minutes, _ quietHours: QuietHours) -> Bool {
    guard quietHours.enabled else { return false }
    let from = quietHours.fromMinute
    let to = quietHours.toMinute
    let m = normalizeMinute(minute)
    return from <= to ? m >= from && m < to : m >= from || m < to
}
