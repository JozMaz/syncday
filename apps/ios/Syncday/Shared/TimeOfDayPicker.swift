import SyncdayCore
import SwiftUI

/// A time-of-day row bound to minutes since midnight, the way schedules and
/// settings store a time.
struct TimeOfDayPicker: View {
    let title: LocalizedStringKey
    @Binding var minute: Minutes

    var body: some View {
        DatePicker(
            title,
            selection: Binding {
                toInstant(today(in: .current), normalizeMinute(minute), in: .current)
            } set: {
                minute = minuteOfDay(in: .current, now: $0)
            },
            displayedComponents: .hourAndMinute
        )
    }
}
