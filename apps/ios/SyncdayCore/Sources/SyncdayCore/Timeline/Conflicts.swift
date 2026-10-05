public func segmentsOverlap(_ a: any TimeSpan, _ b: any TimeSpan) -> Bool {
    a.startMinute < b.endMinute && b.startMinute < a.endMinute
}

/// Which events each one actually collides with. Only direct overlaps count: an
/// event touching one that touches a third is not in conflict with the third.
/// Only segments with at least one conflict appear in the map.
public func conflictsFor(_ segments: [DaySegment]) -> [String: [DaySegment]] {
    let sorted = segments.sorted { $0.startMinute < $1.startMinute }
    var out: [String: [DaySegment]] = [:]

    var active: [DaySegment] = []
    for segment in sorted {
        active.removeAll { $0.endMinute <= segment.startMinute }
        for open in active where segmentsOverlap(open, segment) {
            out[open.key, default: []].append(segment)
            out[segment.key, default: []].append(open)
        }
        active.append(segment)
    }

    return out.mapValues { $0.sorted { $0.startMinute < $1.startMinute } }
}

public struct Slot: TimeSpan, Hashable, Sendable {
    public var startMinute: Minutes
    public var endMinute: Minutes
    /// The event being edited, which must not conflict with itself.
    public var ruleId: Id?

    public init(startMinute: Minutes, endMinute: Minutes, ruleId: Id? = nil) {
        self.startMinute = startMinute
        self.endMinute = endMinute
        self.ruleId = ruleId
    }
}

public func conflictsWithSlot(_ slot: Slot, _ segments: [DaySegment]) -> [DaySegment] {
    segments
        .filter { $0.ruleId != slot.ruleId && segmentsOverlap(slot, $0) }
        .sorted { $0.startMinute < $1.startMinute }
}
