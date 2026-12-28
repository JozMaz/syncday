import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One day as the chosen scope sees it, live from the local store, with the
/// week above it and, on today, what is happening now. Swiping it sideways
/// moves to the next or previous day.
struct DayView: View {
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(CalendarFeed.self) private var calendar
    @State private var day = DaySnapshot()
    @State private var responses: [EventResponse] = []
    @State private var calendarDay = CalendarFeed.Day()
    let date: LocalDate
    let moment: Moment
    let scope: TodayScope
    let select: (LocalDate) -> Void

    var body: some View {
        let visible = day.segments.filter(scope.includes)
        // The iPhone's calendar is the viewer's own, so a single group's view leaves it out.
        let events = scope.hidesGroup ? CalendarFeed.Day() : calendarDay
        let items = buildDayTimeline(visible, calendar: events.timed)
        // Worked out against everything, so a personal block still warns about
        // the meeting it clashes with at work.
        let conflicts = conflictsFor(day.segments)

        ScrollView {
            LazyVStack(spacing: Spacing.sm + 2) {
                DayHeader(date: date, moment: moment, day: day, scope: scope, allDay: events.allDay, select: select)
                    .padding(.bottom, Spacing.md)

                if items.isEmpty { EmptyDay().slidesWithDay() }
                ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                    row(item, conflicts: conflicts).appear(index: index).slidesWithDay()
                }
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.bottom, Spacing.xxl * 3)
            .animation(.smooth, value: items)
        }
        .defaultScrollAnchor(DemoToday.scrollsToEnd ? .bottom : nil)
        .daySwiping(date: date, select: select)
        .demoScroll()
        .live($day, id: date) { [date] db in try DaySnapshot.fetch(db, on: date) }
        .task(id: CalendarRead(date: date, revision: calendar.revision)) { calendarDay = calendar.day(date) }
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
        case .calendar(let block):
            CalendarEventRow(block: block, date: date) {
                router.present(.newEvent(NewEventSeed(date: date, startMinute: block.endMinute, groupId: scope.target)))
            }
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

/// What the day's calendar events are read again for: another day, or a change
/// in the calendars or which of them show.
private struct CalendarRead: Hashable {
    let date: LocalDate
    let revision: Int
}
