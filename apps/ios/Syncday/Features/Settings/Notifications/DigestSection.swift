import SyncdayCore
import SwiftUI
import UserNotifications

/// The morning briefing and evening review, a Pro feature.
struct DigestSection: View {
    @Environment(AppEnvironment.self) private var environment
    private static let briefingDefault: Minutes = 450
    private static let reviewDefault: Minutes = 1260

    @Binding var settings: UserSettings
    @State private var blocked: SystemPermission?

    var body: some View {
        Section {
            PermissionNote(permission: .notifications)
            PremiumGate(.smartPlanning, label: "Daily recap") {
                OptionalTimeRows(
                    title: "Morning briefing", minute: $settings.briefingMinute, defaultMinute: Self.briefingDefault,
                    turnedOn: askForNotifications
                )
                OptionalTimeRows(
                    title: "Evening review", minute: $settings.reviewMinute, defaultMinute: Self.reviewDefault,
                    turnedOn: askForNotifications
                )
            }
        } header: {
            Text("Notifications")
        } footer: {
            Text("A morning look at the day ahead and an evening check-in on how it went.")
        }
        .themedRows()
        .permissionAlert($blocked)
    }

    /// A recap is a notification, so turning one on is the moment to ask, or,
    /// after an earlier no, to say where to change it.
    private func askForNotifications() {
        Task {
            switch await SystemPermission.askForNotifications() {
            case .granted: await environment.notifications.refresh()
            case .declined: break
            case .blocked: blocked = .notifications
            }
        }
    }
}
