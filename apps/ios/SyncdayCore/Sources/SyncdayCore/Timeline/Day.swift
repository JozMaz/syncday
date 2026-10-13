public enum TimelineItem: Identifiable, Hashable, Sendable {
    case segment(DaySegment, lane: Int, laneCount: Int)
    case gap(Gap)
    /// An event from the iPhone's calendars, shown beside the plans.
    case calendar(CalendarBlock)

    public var key: String {
        switch self {
        case .segment(let segment, _, _): segment.key
        case .gap(let gap): "gap:\(gap.startMinute)-\(gap.endMinute)"
        case .calendar(let block): "calendar:\(block.id)"
        }
    }

    public var startMinute: Minutes {
        switch self {
        case .segment(let segment, _, _): segment.startMinute
        case .gap(let gap): gap.startMinute
        case .calendar(let block): block.startMinute
        }
    }

    public var id: String { key }
}

/// The day's plans with the free time between them. Calendar events take up
/// time too, so a gap is never offered in the middle of a meeting.
public func buildDayTimeline(
    _ segments: [DaySegment], calendar: [CalendarBlock] = [], _ options: GapOptions = GapOptions()
) -> [TimelineItem] {
    let busy: [any TimeSpan] = (segments as [any TimeSpan] + calendar).sorted { $0.startMinute < $1.startMinute }
    let items = assignLanes(segments).map { TimelineItem.segment($0.segment, lane: $0.lane, laneCount: $0.laneCount) }
        + calendar.map(TimelineItem.calendar)
        + findGaps(busy, options).map(TimelineItem.gap)
    return items.sorted { $0.startMinute < $1.startMinute }
}
