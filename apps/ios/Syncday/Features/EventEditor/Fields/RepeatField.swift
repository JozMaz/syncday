import SyncdayCore
import SyncdayUI
import SwiftUI

/// Once, on chosen days of the week, or monthly on the start date's day.
struct RepeatField: View {
    @Binding var choice: RepeatChoice
    let startDate: LocalDate
    let weekStart: Weekday

    var body: some View {
        let mode = RepeatMode(choice.freq)
        Section("Repeat") {
            Picker("Repeat", selection: Binding(get: { mode }, set: { choice = .mode($0) })) {
                Text("Once").tag(RepeatMode.once)
                Text("Repeats").tag(RepeatMode.days)
                Text("Monthly").tag(RepeatMode.monthly)
            }
            .pickerStyle(.segmented)
            .labelsHidden()

            if mode == .days {
                WeekdayPicker(
                    Binding(get: { choice.days(startingOn: startDate) }, set: { choice = .days($0) }),
                    start: weekStart
                )
                .padding(.vertical, Spacing.xs)
            }
        }
        .themedRows()
        .sensoryFeedback(.selection, trigger: mode)
    }
}
