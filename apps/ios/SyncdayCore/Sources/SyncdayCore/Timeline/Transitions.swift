/// The moments in the next day when what is on now or next changes: the start
/// and end of every block. A widget gets one entry per moment, so WidgetKit can
/// move it along on its own without the app ever running.
public func timelineTransitions(_ segments: [DaySegment], _ moment: Moment, limit: Int = 40) -> [Minutes] {
    let horizon = moment.minute + minutesPerDay
    var points: Set<Minutes> = [moment.minute]
    for segment in segments {
        let offset = moment.date.days(to: segment.date) * minutesPerDay
        for edge in [segment.startMinute + offset, segment.endMinute + offset] where edge > moment.minute && edge <= horizon {
            points.insert(edge)
        }
    }
    return Array(points.sorted().prefix(limit))
}
