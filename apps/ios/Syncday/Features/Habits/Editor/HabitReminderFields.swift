import SyncdayCore
import SwiftUI

/// Nudges at a steady pace inside a daily window. Only the settings live here;
/// the notifications are planned from them elsewhere.
struct HabitReminderFields: View {
    @Binding var draft: HabitDraft
    @State private var blocked: SystemPermission?

    private static let intervals = [30, 60, 90, 120, 180]
    private static let defaultInterval = 90

    var body: some View {
        Section {
            Toggle("Remind me", isOn: reminding.animation())
            if let every = draft.remindEveryMin {
                SegmentedRow(
                    title: "Every",
                    selection: Binding(get: { every }, set: { draft.remindEveryMin = $0 }),
                    options: Self.intervals,
                    label: Self.label
                )
                DatePicker("From", selection: $draft.windowFrom.timeOfDay, displayedComponents: .hourAndMinute)
                DatePicker("Until", selection: $draft.windowTo.timeOfDay, displayedComponents: .hourAndMinute)
            }
        } header: {
            Text("Reminders")
        } footer: {
            Text("Reminders count from your last log and stop once the goal is met.")
        }
        .themedRows()
        .permissionAlert($blocked)
    }

    private var reminding: Binding<Bool> {
        Binding(
            get: { draft.remindEveryMin != nil },
            set: { isOn in
                draft.remindEveryMin = isOn ? Self.defaultInterval : nil
                guard isOn else { return }
                Task { if await SystemPermission.askForNotifications() == .blocked { blocked = .notifications } }
            }
        )
    }

    private static func label(_ minutes: Int) -> String {
        if minutes < 60 { return formatDuration(minutes) }
        let hours = (Double(minutes) / 60).formatted(.number.precision(.fractionLength(0...1)))
        return String(localized: "\(hours)h", comment: "Every so many hours, compact, e.g. 1.5h")
    }
}

private extension Binding where Value == Minutes {
    /// A minute of the day as today's clock time, for a time-only DatePicker.
    var timeOfDay: Binding<Date> {
        Binding<Date>(
            get: {
                Calendar.current.date(bySettingHour: wrappedValue / 60, minute: wrappedValue % 60, second: 0, of: .now) ?? .now
            },
            set: { date in
                let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
                wrappedValue = (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
            }
        )
    }
}
