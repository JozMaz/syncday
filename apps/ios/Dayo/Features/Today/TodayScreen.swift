import DayoCore
import DayoUI
import SwiftUI

struct TodayScreen: View {
    @Environment(\.theme) private var theme
    /// Nil follows today, so the screen rolls over at midnight on its own.
    @State private var selection: LocalDate?

    var body: some View {
        NavigationStack {
            TimelineView(.everyMinute) { context in
                let moment = Moment(
                    date: today(in: .current, now: context.date), minute: minuteOfDay(in: .current, now: context.date)
                )
                let date = selection ?? moment.date

                DayView(date: date, moment: moment) { picked in
                    selection = picked == moment.date ? nil : picked
                }
                .navigationTitle(date == moment.date ? "Today" : title(of: date))
                .toolbar {
                    if date != moment.date {
                        ToolbarItem(placement: .topBarTrailing) {
                            Button("Today") { selection = nil }
                        }
                    }
                }
            }
            .background(theme.bg)
        }
    }

    private func title(of date: LocalDate) -> String {
        toInstant(date, 0, in: .current).formatted(.dateTime.weekday(.wide).day().month())
    }
}
