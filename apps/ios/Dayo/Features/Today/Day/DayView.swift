import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// One day, live from the local store, with the week above it and, on today,
/// what is happening now.
struct DayView: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var day = DaySnapshot()
    let date: LocalDate
    let moment: Moment
    let select: (LocalDate) -> Void

    private var isToday: Bool { date == moment.date }

    var body: some View {
        let items = buildDayTimeline(day.segments)
        // Worked out against everything, so a personal block still warns about
        // the meeting it clashes with at work.
        let conflicts = conflictsFor(day.segments)

        ScrollView {
            LazyVStack(spacing: Spacing.sm) {
                VStack(spacing: Spacing.lg) {
                    WeekStrip(date: date, today: moment.date, select: select)
                    if isToday {
                        AnnouncementBanner()
                        RolloverBanner(today: moment.date)
                        nowCard
                        HabitsStrip(today: moment.date)
                        SharedGoalsCard(today: moment.date)
                    }
                }
                .padding(.bottom, Spacing.md)

                if items.isEmpty { EmptyDay() }
                ForEach(items) { item in
                    switch item {
                    case .segment(let segment, _, _):
                        EventRow(
                            segment: segment, day: day, conflicts: conflicts[segment.key],
                            today: moment.date, nowMinute: moment.minute
                        )
                    case .gap(let gap):
                        GapRow(gap: gap)
                    }
                }
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.bottom, Spacing.xxl * 3)
            .animation(.smooth, value: items)
        }
        .task(id: date) {
            let date = date
            do {
                for try await next in environment.database.values({ db in try DaySnapshot.fetch(db, on: date) }) {
                    day = next
                }
            } catch {}
        }
    }

    private var nowCard: some View {
        let completion = completionOf(day.segments, day.marks)
        return NowCard(
            snapshot: buildNowSnapshot(day.segments + day.nextDay, moment),
            day: day,
            dayComplete: isDayComplete(completion),
            toggleDone: toggleDone
        )
    }

    private func toggleDone(_ segment: DaySegment) {
        let marks = MarkRepository(environment.database)
        let done = day.mark(of: segment) == .done
        let (ruleId, date) = (segment.ruleId, segment.occurrenceDate)
        Task {
            if done {
                try? await marks.clear(ruleId, on: date)
            } else {
                try? await marks.mark(ruleId, on: date, .done)
            }
        }
    }
}
