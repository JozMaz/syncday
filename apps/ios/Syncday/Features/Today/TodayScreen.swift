import SyncdayCore
import SyncdayUI
import SwiftUI

struct TodayScreen: View {
    @Environment(\.theme) private var theme
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(Directory.self) private var directory
    @AppStorage(TodayScope.storageKey) private var storedScope = ""
    /// Nil follows today, so the screen rolls over at midnight on its own.
    @State private var selection = DemoToday.selection

    var body: some View {
        NavigationStack {
            TimelineView(.everyMinute) { context in
                let moment = DemoToday.moment(Moment(
                    date: today(in: .current, now: context.date), minute: minuteOfDay(in: .current, now: context.date)
                ))
                let date = selection ?? moment.date
                let scope = TodayScope(stored: storedScope, directory: directory)

                DayView(date: date, moment: moment, scope: scope) { select($0, today: moment.date) }
                    .navigationTitle(date == moment.date ? String(localized: "Today") : date.dayTitle)
                    .toolbar {
                        TodayToolbar(
                            isToday: date == moment.date,
                            jumpToToday: { selection = nil },
                            shift: { select(date.adding(days: $0), today: moment.date) },
                            newEvent: { router.present(.newEvent(NewEventSeed(date: date, groupId: scope.target))) },
                            saveTemplate: { router.gated(.dayTemplates, entitlements) { router.present(.saveTemplate(date)) } },
                            useTemplate: { router.gated(.dayTemplates, entitlements) { router.present(.templates(date)) } }
                        )
                    }
            }
            .themedBackground()
        }
        .announcementAlerts()
    }

    private func select(_ date: LocalDate, today: LocalDate) {
        selection = date == today ? nil : date
    }
}
