import SyncdayCore
import SyncdayData
import Foundation

/// One block as a widget shows it.
struct DayItem: Hashable {
    let title: String
    let symbol: String
    let color: ColorKey
    let range: String
    let startsAt: Date
    let endsAt: Date

    init(_ segment: DaySegment, _ day: DaySnapshot) {
        let activity = day.activities[segment.activityId]
        title = day.title(of: segment) ?? String(localized: "Untitled")
        symbol = activity?.symbol ?? "circle.fill"
        color = activity?.color ?? .graphite
        range = formatRange(segment.startMinute, segment.endMinute)
        startsAt = toInstant(segment.date, segment.startMinute, in: .current)
        endsAt = toInstant(segment.date, segment.endMinute, in: .current)
    }
}
