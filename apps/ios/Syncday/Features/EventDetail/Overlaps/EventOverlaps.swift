import SyncdayCore
import SyncdayData
import Foundation

/// One event on the day, as the overlap views draw it.
struct OverlapItem: Hashable {
    let segment: DaySegment
    let activity: Activity?
    let title: String

    init(_ segment: DaySegment, _ day: DaySnapshot) {
        self.segment = segment
        activity = day.activities[segment.activityId]
        title = day.title(of: segment) ?? String(localized: "Untitled")
    }
}

/// Something the event clashes with, and exactly which stretch they share.
struct OverlapEntry: Identifiable, Hashable {
    let item: OverlapItem
    let window: OverlapWindow

    var id: String { item.segment.key }
    var segment: DaySegment { item.segment }
}

/// What this occurrence collides with on the day, worked out against every
/// scope, the same way the day list warns about it.
struct EventOverlaps {
    let focus: OverlapItem
    let entries: [OverlapEntry]

    init?(_ day: DaySnapshot, ruleId: Id) {
        guard let segment = day.segments.first(where: { $0.ruleId == ruleId }) else { return nil }
        focus = OverlapItem(segment, day)
        entries = (conflictsFor(day.segments)[segment.key] ?? []).compactMap { other in
            overlapWindow(segment, other).map { OverlapEntry(item: OverlapItem(other, day), window: $0) }
        }
    }
}
