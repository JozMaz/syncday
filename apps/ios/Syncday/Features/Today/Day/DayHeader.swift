import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Everything above the day's list: the scope, the week, and on today the
/// announcements, yesterday's leftovers, what is on now, and the habits; then
/// any all-day calendar events.
struct DayHeader: View {
    @State private var notes: [GroupNote] = []
    @State private var unfinished: [DaySegment] = []
    let date: LocalDate
    let moment: Moment
    let day: DaySnapshot
    let scope: TodayScope
    /// The day's all-day calendar events, already left out for a single group.
    let allDay: [CalendarAllDay]
    let select: (LocalDate) -> Void

    var body: some View {
        VStack(spacing: Spacing.lg) {
            ScopeSwitcher(scope: scope.scope)
            WeekStrip(date: date, today: moment.date, select: select)
            Group {
                if date == moment.date {
                    AnnouncementBanner(notes: notes)
                    RolloverBanner(today: moment.date, unfinished: unfinished)
                    nowCard
                    HabitsSection(today: moment.date)
                }
                AllDayStrip(events: allDay)
            }
            .slidesWithDay()
        }
        .animation(.smooth, value: notes)
        .animation(.smooth, value: unfinished)
        .animation(.smooth, value: allDay)
        .live($notes) { db in try ClubQuery.notes(db) }
        .live($unfinished, id: moment.date) { [yesterday = moment.date.adding(days: -1)] db in
            try UnfinishedQuery.fetch(db, on: yesterday)
        }
    }

    private var nowCard: some View {
        let visible = day.segments.filter(scope.includes)
        let dayComplete = isDayComplete(completionOf(visible, day.marks))
        return NowCard(
            snapshot: buildNowSnapshot((day.segments + day.nextDay).filter(scope.includes), moment),
            moment: moment,
            day: day,
            dayComplete: dayComplete
        )
        .reviewPrompt(dayComplete: dayComplete, today: moment.date)
    }
}
