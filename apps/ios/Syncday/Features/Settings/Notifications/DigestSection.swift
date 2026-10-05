import SyncdayCore
import SwiftUI
import UserNotifications

/// The morning briefing and evening review, a Pro feature.
struct DigestSection: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Entitlements.self) private var entitlements
    private static let briefingDefault: Minutes = 450
    private static let reviewDefault: Minutes = 1260

    @Binding var settings: UserSettings

    var body: some View {
        Section {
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
            if entitlements.can(.smartPlanning) { Text("Daily recap") }
        } footer: {
            Text("A morning look at the day ahead and an evening check-in on how it went.")
        }
        .themedRows()
    }

    /// A recap is a notification, so turning one on is the moment to ask.
    private func askForNotifications() {
        Task { await environment.notifications.refresh(asking: true) }
    }
}
