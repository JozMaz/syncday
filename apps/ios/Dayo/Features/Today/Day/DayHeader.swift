import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// Everything above the day's list: the scope, the week, and on today the
/// announcements, yesterday's leftovers, what is on now, and the habits.
struct DayHeader: View {
    @State private var notes: [GroupNote] = []
    @State private var unfinished: [DaySegment] = []
    let date: LocalDate
    let moment: Moment
    let day: DaySnapshot
    let scope: TodayScope
    let select: (LocalDate) -> Void

    var body: some View {
        VStack(spacing: Spacing.lg) {
            ScopeSwitcher(scope: scope.scope)
            WeekStrip(date: date, today: moment.date, select: select)
            if date == moment.date {
                AnnouncementBanner(notes: notes)
                RolloverBanner(today: moment.date, unfinished: unfinished)
                nowCard
                HabitsStrip(today: moment.date)
                SharedGoalsCard(today: moment.date)
            }
        }
        .animation(.smooth, value: notes)
        .animation(.smooth, value: unfinished)
        .live($notes) { db in try ClubQuery.notes(db) }
        .live($unfinished, id: moment.date) { [yesterday = moment.date.adding(days: -1)] db in
            try UnfinishedQuery.fetch(db, on: yesterday)
        }
    }

    private var nowCard: some View {
        let visible = day.segments.filter(scope.includes)
        return NowCard(
            snapshot: buildNowSnapshot((day.segments + day.nextDay).filter(scope.includes), moment),
            day: day,
            dayComplete: isDayComplete(completionOf(visible, day.marks))
        )
    }
}
