import DayoCore
import DayoUI
import SwiftUI

struct TodayScreen: View {
    @Environment(\.theme) private var theme
    @Environment(Router.self) private var router
    @Environment(Directory.self) private var directory
    @AppStorage(TodayScope.storageKey) private var storedScope = ""
    /// Nil follows today, so the screen rolls over at midnight on its own.
    @State private var selection: LocalDate?

    var body: some View {
        NavigationStack {
            TimelineView(.everyMinute) { context in
                let moment = Moment(
                    date: today(in: .current, now: context.date), minute: minuteOfDay(in: .current, now: context.date)
                )
                let date = selection ?? moment.date
                let scope = TodayScope(stored: storedScope, directory: directory)

                DayView(date: date, moment: moment, scope: scope) { select($0, today: moment.date) }
                    .navigationTitle(date == moment.date ? String(localized: "Today") : title(of: date))
                    .toolbar {
                        TodayToolbar(
                            isToday: date == moment.date,
                            jumpToToday: { selection = nil },
                            shift: { select(date.adding(days: $0), today: moment.date) },
                            newEvent: { router.present(.newEvent(NewEventSeed(date: date, groupId: scope.target))) }
                        )
                    }
            }
            .background(theme.bg)
        }
        .pendingPaywall()
        .announcementAlerts()
    }

    private func select(_ date: LocalDate, today: LocalDate) {
        selection = date == today ? nil : date
    }

    private func title(of date: LocalDate) -> String {
        toInstant(date, 0, in: .current).formatted(.dateTime.weekday(.wide).day().month())
    }
}
