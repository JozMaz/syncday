public struct Completion: Hashable, Sendable {
    public var total: Int
    public var done: Int
    public var missed: Int

    public init(total: Int = 0, done: Int = 0, missed: Int = 0) {
        self.total = total
        self.done = done
        self.missed = missed
    }
}

/// Counts occurrences, not segments: a block past midnight is still one event.
public func completionOf(_ segments: [DaySegment], _ marks: MarkIndex) -> Completion {
    var seen = Set<String>()
    var out = Completion()

    for segment in segments {
        guard seen.insert(segment.occurrenceKey).inserted else { continue }

        out.total += 1
        switch markOf(marks, segment.ruleId, segment.occurrenceDate) {
        case .done: out.done += 1
        case .skipped: out.missed += 1
        case nil: break
        }
    }

    return out
}

public func isDayComplete(_ completion: Completion) -> Bool {
    completion.total > 0 && completion.done > 0 && completion.done + completion.missed == completion.total
}
