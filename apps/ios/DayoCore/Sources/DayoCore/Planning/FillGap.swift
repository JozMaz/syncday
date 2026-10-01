public struct GapSuggestion: Hashable, Sendable {
    public var activityId: Id
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    /// How often this was done around this time of day in the history window.
    public var timesAround: Int

    public init(activityId: Id, startMinute: Minutes, durationMin: DurationMinutes, timesAround: Int) {
        self.activityId = activityId
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.timesAround = timesAround
    }
}

/// Within this many minutes of the gap's start counts as "around this time".
private let nearMin = 90
private let minSlot = 15

/// What to do with a free stretch, from what the person usually does at this
/// time of day. A suggestion never runs past the gap; an activity longer than
/// the gap is offered at the gap's length.
public func suggestForGap(
    _ gap: Gap, _ activities: [Activity], _ history: [Occurrence], limit: Int = 3
) -> [GapSuggestion] {
    let length = gap.endMinute - gap.startMinute
    if length < minSlot { return [] }

    var near: [Id: Int] = [:]
    for occurrence in history where abs(occurrence.startMinute - gap.startMinute) <= nearMin {
        near[occurrence.activityId, default: 0] += 1
    }

    let ranked = activities
        .filter { !$0.isArchived && $0.deletedAt == nil }
        .enumerated()
        .map { index, activity in
            (index: index, sortOrder: activity.sortOrder, suggestion: GapSuggestion(
                activityId: activity.id,
                startMinute: gap.startMinute,
                durationMin: min(activity.defaultDurationMin, length),
                timesAround: near[activity.id] ?? 0
            ))
        }
        .sorted { a, b in
            if a.suggestion.timesAround != b.suggestion.timesAround {
                return a.suggestion.timesAround > b.suggestion.timesAround
            }
            if a.sortOrder != b.sortOrder { return a.sortOrder < b.sortOrder }
            return a.index < b.index
        }

    return ranked.prefix(max(0, limit)).map(\.suggestion)
}
