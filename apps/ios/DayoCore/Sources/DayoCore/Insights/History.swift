public enum HistoryState: String, CaseIterable, Codable, Hashable, Sendable {
    case done
    case skipped
    case missed
}

public struct HistoryEntry: Hashable, Sendable {
    public var date: LocalDate
    public var state: HistoryState

    public init(date: LocalDate, state: HistoryState) {
        self.date = date
        self.state = state
    }
}

public struct OccurrenceHistory: Hashable, Sendable {
    /// Oldest first, so it reads left to right like a timeline.
    public var entries: [HistoryEntry]
    /// Done in a row, newest backwards; a skip is a decision, so it does not break it.
    public var streak: Int
    /// Share done of those not skipped, or nil with nothing to judge yet.
    public var doneRate: Double?

    public init(entries: [HistoryEntry], streak: Int, doneRate: Double? = nil) {
        self.entries = entries
        self.streak = streak
        self.doneRate = doneRate
    }
}

/// An occurrence enters the history once it is marked or over. One still ahead
/// or running and unmarked has not had its chance yet, so it is not a miss.
private func stateOf(_ occurrence: Occurrence, _ marks: MarkIndex, _ now: Moment) -> HistoryState? {
    switch markOf(marks, occurrence.ruleId, occurrence.date) {
    case .done: return .done
    case .skipped: return .skipped
    case nil: break
    }
    if case .ended = phaseOf(occurrence, now) { return .missed }
    return nil
}

public func occurrenceHistory(
    _ occurrences: [Occurrence], _ marks: MarkIndex, _ now: Moment, limit: Int = 12
) -> OccurrenceHistory {
    let settled = occurrences.compactMap { occurrence in
        stateOf(occurrence, marks, now).map { HistoryEntry(date: occurrence.date, state: $0) }
    }
    let entries = Array(settled.suffix(limit))

    var streak = 0
    for entry in entries.reversed() {
        if entry.state == .missed { break }
        if entry.state == .done { streak += 1 }
    }

    let judged = entries.filter { $0.state != .skipped }
    let done = judged.filter { $0.state == .done }.count

    return OccurrenceHistory(
        entries: entries,
        streak: streak,
        doneRate: judged.isEmpty ? nil : Double(done) / Double(judged.count)
    )
}
