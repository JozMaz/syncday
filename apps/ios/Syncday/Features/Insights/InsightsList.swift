import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The chosen period, live from the local store: how it went, how the team
/// did, and where the planned time went.
struct InsightsList: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    @Binding var period: InsightsPeriod
    let today: LocalDate
    @State private var insights = InsightsSnapshot()
    @State private var habits: [HabitHistory] = []
    @State private var team: [Id: [MemberProgressCounts]] = [:]

    var body: some View {
        let range = DateRange(period, around: today)
        let viewerId = directory.viewerId
        let led = directory.groups.filter { $0.access.role != .member && $0.group.ownerPlan == .pro }

        List {
            PeriodPicker(period: $period)
            ReviewSection(review: insights.review, habits: habits, dayCount: range.dayCount, today: today)
            TeamProgress(groups: led, progress: team).id("middle")
            PlannedTimeSection(summary: insights.summary, dayCount: range.dayCount)
            ActivityBreakdown(summary: insights.summary, activities: insights.activities).id("end")
        }
        .demoScroll()
        .scrollContentBackground(.hidden)
        .background(theme.bg)
        .animation(.smooth, value: insights)
        .live($insights, id: [range.from, range.to, today]) { db in
            try InsightsSnapshot.fetch(db, in: range, today: today)
        }
        .live($habits, id: HabitKey(today: today, viewerId: viewerId)) { db in
            try HabitHistory.fetch(db, today: today, viewerId: viewerId)
        }
        .teamProgress($team, groups: led.map(\.id), range: range)
    }
}

private struct HabitKey: Equatable {
    let today: LocalDate
    let viewerId: Id?
}
