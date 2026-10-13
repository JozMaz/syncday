import ActivityKit
import SwiftUI
import UserNotifications

/// Something Syncday needs switched on in the iPhone's Settings. Without it an
/// action quietly does nothing, so the app says so and offers the way there.
enum SystemPermission: String, Identifiable {
    case notifications, liveActivities

    var id: String { rawValue }

    var title: LocalizedStringKey {
        switch self {
        case .notifications: "Notifications are off"
        case .liveActivities: "Live Activities are off"
        }
    }

    var message: LocalizedStringKey {
        switch self {
        case .notifications:
            "Reminders and recaps can't reach you until notifications for Syncday are on. You can turn them on in Settings."
        case .liveActivities:
            "Syncday can't show timers on the Lock Screen and in the Dynamic Island until Live Activities are on. You can turn them on in Settings."
        }
    }

    /// The one-line version, for a note that stays on screen.
    var note: LocalizedStringKey {
        switch self {
        case .notifications: "Notifications for Syncday are off, so reminders won't arrive."
        case .liveActivities: "Live Activities are off, so the timer stays in the app."
        }
    }

    /// Whether it is on. Notifications are asked for the first time when
    /// `asking`; after a no, only Settings can change the answer.
    func isOn(asking: Bool = false) async -> Bool {
        switch self {
        case .liveActivities:
            return ActivityAuthorizationInfo().areActivitiesEnabled
        case .notifications:
            let center = UNUserNotificationCenter.current()
            switch await center.notificationSettings().authorizationStatus {
            case .authorized, .provisional, .ephemeral: return true
            case .notDetermined:
                guard asking else { return true }
                return (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            default: return false
            }
        }
    }

    static func openSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }
}
