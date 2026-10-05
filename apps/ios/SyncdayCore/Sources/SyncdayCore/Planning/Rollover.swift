/// Occurrences from a day that nobody marked done or missed. Only whole events
/// that started on that day count; the tail of last night's block does not.
public func unfinishedOn(_ segments: [DaySegment], _ marks: MarkIndex) -> [DaySegment] {
    segments.filter { segment in
        !segment.continuesFromPrevDay && markOf(marks, segment.ruleId, segment.occurrenceDate) == nil
    }
}

public struct RolloverSlot: Hashable, Sendable {
    public var segment: DaySegment
    public var startMinute: Minutes

    public init(segment: DaySegment, startMinute: Minutes) {
        self.segment = segment
        self.startMinute = startMinute
    }
}

public struct RolloverOptions: Hashable, Sendable {
    /// Nothing is placed before this, e.g. the current minute when moving to today.
    public var notBefore: Minutes
    public var dayStart: Minutes
    public var dayEnd: Minutes

    public init(notBefore: Minutes = 0, dayStart: Minutes = 480, dayEnd: Minutes = 1320) {
        self.notBefore = notBefore
        self.dayStart = dayStart
        self.dayEnd = dayEnd
    }
}

/// Finds each carried-over event the first free stretch that fits on the target
/// day, packing them in order. One that fits nowhere keeps its original time.
public func planRollover(
    _ items: [DaySegment], _ targetDay: [DaySegment], _ options: RolloverOptions = RolloverOptions()
) -> [RolloverSlot] {
    let from = max(options.dayStart, options.notBefore)
    let dayEnd = options.dayEnd
    var taken = targetDay.map { Gap(startMinute: $0.startMinute, endMinute: $0.endMinute) }
    var out: [RolloverSlot] = []

    for segment in items {
        let duration = segment.endMinute - segment.startMinute
        let bounds = ([Gap(startMinute: 0, endMinute: from)] + taken + [Gap(startMinute: dayEnd, endMinute: dayEnd)])
            .sorted { $0.startMinute < $1.startMinute }

        let gap = findGaps(bounds, GapOptions(minMinutes: duration)).first { candidate in
            candidate.startMinute >= from && candidate.startMinute + duration <= dayEnd
        }
        let startMinute = gap?.startMinute ?? segment.startMinute
        out.append(RolloverSlot(segment: segment, startMinute: startMinute))
        taken.append(Gap(startMinute: startMinute, endMinute: startMinute + duration))
    }

    return out
}
