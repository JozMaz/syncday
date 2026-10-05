import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One day as the chosen scope sees it, live from the local store, with the
/// week above it and, on today, what is happening now.
struct DayView: View {
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @State private var day = DaySnapshot()
    @State private var responses: [EventResponse] = []
    let date: LocalDate
    let moment: Moment
    let scope: TodayScope
    let select: (LocalDate) -> Void

    var body: some View {
        let visible = day.segments.filter(scope.includes)
        let items = buildDayTimeline(visible)
        // Worked out against everything, so a personal block still warns about
        // the meeting it clashes with at work.
        let conflicts = conflictsFor(day.segments)

        ScrollView {
            LazyVStack(spacing: Spacing.sm + 2) {
                DayHeader(date: date, moment: moment, day: day, scope: scope, select: select)
                    .padding(.bottom, Spacing.md)

                if items.isEmpty { EmptyDay() }
                ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                    row(item, conflicts: conflicts).appear(index: index)
                }
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.bottom, Spacing.xxl * 3)
            .animation(.smooth, value: items)
        }
        .defaultScrollAnchor(DemoToday.scrollsToEnd ? .bottom : nil)
        .demoScroll()
        .live($day, id: date) { [date] db in try DaySnapshot.fetch(db, on: date) }
        .live($responses, id: date) { [date] db in try ClubQuery.responses(db, from: date.adding(days: -1), through: date) }
    }

    @ViewBuilder
    private func row(_ item: TimelineItem, conflicts: [String: [DaySegment]]) -> some View {
        switch item {
        case .segment(let segment, _, _):
            EventRow(
                segment: segment, day: day, conflicts: conflicts[segment.key], today: moment.date, nowMinute: moment.minute,
                going: going(segment), hidesGroup: scope.hidesGroup
            )
        case .gap(let gap):
            GapRow(gap: gap, fill: fill(gap)) {
                router.present(.newEvent(NewEventSeed(date: date, startMinute: gap.startMinute, groupId: scope.target)))
            }
        }
    }

    private func going(_ segment: DaySegment) -> Int {
        guard segment.groupId != nil else { return 0 }
        return summarizeRsvp(responses, ruleId: segment.ruleId, date: segment.occurrenceDate, viewerId: session.viewerId)
            .summary.going.count
    }

    private func fill(_ gap: Gap) -> (() -> Void)? {
        guard let seed = FillGapSeed(gap: gap, on: date, at: moment, groupId: scope.target) else { return nil }
        return { router.gated(.smartPlanning, entitlements) { router.present(.fillGap(seed)) } }
    }
}
