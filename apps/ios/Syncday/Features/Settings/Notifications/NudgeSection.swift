import SyncdayData
import SwiftUI

/// The morning nudge on a day with nothing planned. Free, on by default, and
/// kept on this phone only, like the system's own notification switch.
struct NudgeSection: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var isOn = true
    @State private var blocked: SystemPermission?

    var body: some View {
        Section {
            Toggle("Morning nudge", isOn: Binding { isOn } set: { change(to: $0) })
        } header: {
            Text("Notifications")
        } footer: {
            Text("On a morning with nothing planned, a short note reminds you to plan your day.")
        }
        .themedRows()
        .permissionAlert($blocked)
        .onAppear { isOn = NudgeStore(environment.storage).isOn }
    }

    private func change(to on: Bool) {
        isOn = on
        NudgeStore(environment.storage).setOn(on)
        Task {
            if on, case .blocked = await SystemPermission.askForNotifications() { blocked = .notifications }
            await environment.notifications.refresh()
        }
    }
}
