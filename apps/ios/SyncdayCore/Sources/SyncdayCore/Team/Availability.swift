public struct BusyBlock: TimeSpan, Codable, Hashable, Sendable {
    public var startMinute: Minutes
    public var endMinute: Minutes
    /// Shown for group events; nil for someone's private time, which only reads as busy.
    public var title: String?
    public var ruleId: Id?

    public init(startMinute: Minutes, endMinute: Minutes, title: String? = nil, ruleId: Id? = nil) {
        self.startMinute = startMinute
        self.endMinute = endMinute
        self.title = title
        self.ruleId = ruleId
    }
}

/// What keeps one member busy on a day: group events meant for them (or for
/// everyone), plus their own events when they chose to share being busy.
public func busyFor(_ userId: Id, _ groupSegments: [DaySegment], _ personalSegments: [DaySegment]) -> [BusyBlock] {
    let group = groupSegments
        .filter { ($0.assigneeId ?? "").isEmpty || $0.assigneeId == userId }
        .map { BusyBlock(startMinute: $0.startMinute, endMinute: $0.endMinute, title: $0.title, ruleId: $0.ruleId) }
    let own = personalSegments.map { BusyBlock(startMinute: $0.startMinute, endMinute: $0.endMinute) }
    return (group + own).sorted { $0.startMinute < $1.startMinute }
}

public struct SlotOptions: Hashable, Sendable {
    public var minMinutes: Int
    public var dayStart: Minutes
    public var dayEnd: Minutes
    /// Nothing earlier than this, e.g. now when looking at today.
    public var notBefore: Minutes

    public init(minMinutes: Int, dayStart: Minutes = 480, dayEnd: Minutes = 1080, notBefore: Minutes = 0) {
        self.minMinutes = minMinutes
        self.dayStart = dayStart
        self.dayEnd = dayEnd
        self.notBefore = notBefore
    }
}

/// Stretches where every chosen person is free, long enough for the meeting.
public func commonFreeSlots(_ busy: [[any TimeSpan]], _ options: SlotOptions) -> [Gap] {
    let from = max(options.dayStart, options.notBefore)
    let blocks: [any TimeSpan] = (
        [Gap(startMinute: 0, endMinute: from)]
            + busy.flatMap { $0 }
            + [Gap(startMinute: options.dayEnd, endMinute: minutesPerDay)]
    ).sorted { ($0.startMinute, $0.endMinute) < ($1.startMinute, $1.endMinute) }

    return findGaps(blocks, GapOptions(minMinutes: options.minMinutes))
        .filter { $0.startMinute >= from && $0.endMinute <= options.dayEnd }
}
