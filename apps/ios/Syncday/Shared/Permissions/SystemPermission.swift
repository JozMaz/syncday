import ActivityKit
import EventKit
import SwiftUI
import UserNotifications

/// Something Syncday needs switched on in the iPhone's Settings. Without it an
/// action quietly does nothing, so the app says so and offers the way there.
enum SystemPermission: String, Identifiable {
    case notifications, liveActivities, calendars

    var id: String { rawValue }

    var title: LocalizedStringKey {
        switch self {
        case .notifications: "Notifications are off"
        case .liveActivities: "Live Activities are off"
        case .calendars: "Calendar access is off"
        }
    }

    var message: LocalizedStringKey {
        switch self {
        case .notifications:
            "Reminders and recaps can't reach you until notifications for Syncday are on. You can turn them on in Settings."
        case .liveActivities:
            "Syncday can't show timers on the Lock Screen and in the Dynamic Island until Live Activities are on. You can turn them on in Settings."
        case .calendars:
            "Syncday can't show your calendar events until it has full access to your calendars. You can allow it in Settings."
        }
    }

    /// The one-line version, for a note that stays on screen.
    var note: LocalizedStringKey {
        switch self {
        case .notifications: "Notifications for Syncday are off, so reminders won't arrive."
        case .liveActivities: "Live Activities are off, so the timer stays in the app."
        case .calendars: "Syncday can't read your calendars, so events won't show in Today."
        }
    }

    /// Whether it is on. One iOS hasn't asked about yet counts as on, so no
    /// warning shows before the person has had the chance to answer.
    func isOn() async -> Bool {
        switch self {
        case .liveActivities:
            ActivityAuthorizationInfo().areActivitiesEnabled
        case .calendars:
            [.fullAccess, .notDetermined].contains(EKEventStore.authorizationStatus(for: .event))
        case .notifications:
            await UNUserNotificationCenter.current().notificationSettings().authorizationStatus != .denied
        }
    }

    /// Asks iOS for notifications the first time; see `PermissionAnswer`.
    static func askForNotifications() async -> PermissionAnswer {
        let center = UNUserNotificationCenter.current()
        switch await center.notificationSettings().authorizationStatus {
        case .authorized, .provisional, .ephemeral:
            return .granted
        case .notDetermined:
            let granted = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            return granted ? .granted : .declined
        default:
            return .blocked
        }
    }

    static func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }
}
