import SyncdayCore
import SyncdayData
import WidgetKit

struct DayEntry: TimelineEntry {
    let date: Date
    let current: DayItem?
    let next: DayItem?
    /// What follows the next block, for the large widget.
    let rest: [DayItem]

    static let empty = DayEntry(date: .now, current: nil, next: nil, rest: [])
}

extension DayEntry {
    /// What is on and what comes next at `moment`, from today's and tomorrow's blocks.
    init(day: DaySnapshot, moment: Moment) {
        let segments = day.segments + day.nextDay
        let snapshot = buildNowSnapshot(segments, moment)
        date = toInstant(moment.date, moment.minute, in: .current)
        current = snapshot.current.map { DayItem($0, day) }
        next = snapshot.next.map { DayItem($0, day) }
        let nextStart = snapshot.next.map { moment.date.days(to: $0.date) * minutesPerDay + $0.startMinute }
        rest = segments
            .filter { segment in
                let start = moment.date.days(to: segment.date) * minutesPerDay + segment.startMinute
                return nextStart.map { start > $0 } ?? false
            }
            .sorted { ($0.date, $0.startMinute) < ($1.date, $1.startMinute) }
            .prefix(4)
            .map { DayItem($0, day) }
    }
}
