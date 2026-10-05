/// A slice of one day drawn like a calendar: the event in the first column and
/// whatever clashes with it side by side in the rest.
public struct DayViewLayout: Hashable, Sendable {
    public struct Placed: Hashable, Sendable {
        public var segment: DaySegment
        public var column: Int
    }

    /// Whole hours around every block, so the grid starts and ends on a line.
    public var axis: Gap
    /// The event itself takes the first column; clashes share the rest.
    public var columns: Int
    public var placed: [Placed]
    /// Hours to label, spaced so the grid stays readable.
    public var hours: [Minutes]
}

private let maxHourLabels = 7

public func dayViewLayout(_ focus: DaySegment, _ others: [DaySegment]) -> DayViewLayout {
    let all = [focus] + others
    let start = floorDiv(all.map(\.startMinute).min() ?? focus.startMinute, 60) * 60
    let end = -floorDiv(-(all.map(\.endMinute).max() ?? focus.endMinute), 60) * 60

    let lanes = assignLanes(others.sorted { $0.startMinute < $1.startMinute })
    let otherColumns = max(1, (lanes.map(\.lane).max() ?? 0) + 1)

    let hoursSpanned = (end - start) / 60
    let step = max(1, (hoursSpanned + maxHourLabels - 1) / maxHourLabels) * 60

    return DayViewLayout(
        axis: Gap(startMinute: start, endMinute: end),
        columns: 1 + otherColumns,
        placed: [DayViewLayout.Placed(segment: focus, column: 0)]
            + lanes.map { DayViewLayout.Placed(segment: $0.segment, column: 1 + $0.lane) },
        hours: Array(stride(from: start, through: end, by: step))
    )
}
