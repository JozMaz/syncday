import SyncdayCore
import SwiftUI

struct QuietHoursSection: View {
    @Binding var settings: UserSettings

    var body: some View {
        Section {
            Toggle("Quiet hours", isOn: Binding {
                settings.quietHours.enabled
            } set: { isOn in
                withAnimation { settings.quietHours.enabled = isOn }
            })
            if settings.quietHours.enabled {
                TimeOfDayPicker(title: "From", minute: $settings.quietHours.fromMinute)
                TimeOfDayPicker(title: "Until", minute: $settings.quietHours.toMinute)
            }
        } header: {
            Text("Notifications")
        } footer: {
            Text("No reminders or nudges during these hours.")
        }
        .themedRows()
    }
}
