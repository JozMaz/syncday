import SyncdayCore
import SyncdayUI
import SwiftUI

/// Every day is stored as no mask at all, the same as a habit from before days existed.
struct HabitDaysField: View {
    @Binding var byWeekday: WeekdayMask?
    let weekStart: Weekday

    var body: some View {
        Section("Days") {
            WeekdayPicker(
                Binding(get: { byWeekday ?? .all }, set: { byWeekday = $0 == .all ? nil : $0 }),
                start: weekStart,
                hint: "Reminders only come on these days, and the other days never break a streak."
            )
            .padding(.vertical, Spacing.xs)
        }
        .themedRows()
    }
}
