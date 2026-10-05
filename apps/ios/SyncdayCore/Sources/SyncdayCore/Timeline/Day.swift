public enum TimelineItem: Identifiable, Hashable, Sendable {
    case segment(DaySegment, lane: Int, laneCount: Int)
    case gap(Gap)

    public var key: String {
        switch self {
        case .segment(let segment, _, _): segment.key
        case .gap(let gap): "gap:\(gap.startMinute)-\(gap.endMinute)"
        }
    }

    public var startMinute: Minutes {
        switch self {
        case .segment(let segment, _, _): segment.startMinute
        case .gap(let gap): gap.startMinute
        }
    }

    public var id: String { key }
}

public func buildDayTimeline(_ segments: [DaySegment], _ options: GapOptions = GapOptions()) -> [TimelineItem] {
    let items = assignLanes(segments).map { TimelineItem.segment($0.segment, lane: $0.lane, laneCount: $0.laneCount) }
        + findGaps(segments, options).map(TimelineItem.gap)
    return items.sorted { $0.startMinute < $1.startMinute }
}
