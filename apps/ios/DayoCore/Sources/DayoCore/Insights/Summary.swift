import Foundation


public struct ActivityTotal: Hashable, Sendable {
    public var activityId: Id
    public var minutes: Int
    /// Share of all planned time in the range, 0..1.
    public var share: Double

    public init(activityId: Id, minutes: Int, share: Double) {
        self.activityId = activityId
        self.minutes = minutes
        self.share = share
    }
}

public struct RangeSummary: Hashable, Sendable {
    public var totals: [ActivityTotal]
    public var totalMinutes: Int
    public var busiestActivityId: Id?

    public init(totals: [ActivityTotal], totalMinutes: Int, busiestActivityId: Id? = nil) {
        self.totals = totals
        self.totalMinutes = totalMinutes
        self.busiestActivityId = busiestActivityId
    }
}

private func largestFirst(_ a: ActivityTotal, _ b: ActivityTotal) -> Bool {
    if a.minutes != b.minutes { return a.minutes > b.minutes }
    return a.activityId.localizedCompare(b.activityId) == .orderedAscending
}

/// Minutes per activity across the given occurrences, largest first. Works on
/// occurrences rather than day segments so a block spanning midnight is counted
/// once at its full length instead of twice.
public func summariseByActivity(_ occurrences: [Occurrence]) -> RangeSummary {
    var byActivity: [Id: Int] = [:]
    var totalMinutes = 0

    for occurrence in occurrences where occurrence.durationMin > 0 {
        byActivity[occurrence.activityId, default: 0] += occurrence.durationMin
        totalMinutes += occurrence.durationMin
    }

    let totals: [ActivityTotal] = byActivity
        .map { activityId, minutes in
            let share = totalMinutes == 0 ? 0 : Double(minutes) / Double(totalMinutes)
            return ActivityTotal(activityId: activityId, minutes: minutes, share: share)
        }
        .sorted(by: largestFirst)

    return RangeSummary(totals: totals, totalMinutes: totalMinutes, busiestActivityId: totals.first?.activityId)
}

/// Average minutes per day, for comparing ranges of different lengths.
public func dailyAverage(_ totalMinutes: Int, _ days: Int) -> Int {
    days <= 0 ? 0 : jsRound(Double(totalMinutes) / Double(days))
}
