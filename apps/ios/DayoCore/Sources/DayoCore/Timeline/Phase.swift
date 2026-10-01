public enum OccurrencePhase: Hashable, Sendable {
    case upcoming(minutesUntil: Int)
    case running(minutesLeft: Int, progress: Double)
    case ended(minutesAgo: Int)
}

/// Minutes from `now` to the occurrence's start; negative once it has begun.
private func startsIn(_ occurrence: Occurrence, _ now: Moment) -> Int {
    now.date.days(to: occurrence.date) * minutesPerDay + occurrence.startMinute - now.minute
}

public func phaseOf(_ occurrence: Occurrence, _ now: Moment) -> OccurrencePhase {
    let untilStart = startsIn(occurrence, now)
    if untilStart > 0 { return .upcoming(minutesUntil: untilStart) }

    let elapsed = -untilStart
    if elapsed < occurrence.durationMin {
        return .running(
            minutesLeft: occurrence.durationMin - elapsed,
            progress: Double(elapsed) / Double(occurrence.durationMin)
        )
    }
    return .ended(minutesAgo: elapsed - occurrence.durationMin)
}
