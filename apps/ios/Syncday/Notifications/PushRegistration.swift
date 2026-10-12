import UIKit
import UserNotifications

/// Asks iOS for the device's push token once notifications are allowed. It
/// arrives in `AppDelegate`, which registers it to whoever is signed in.
enum PushRegistration {
    static func registerIfAllowed() async {
        guard await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .authorized else { return }
        UIApplication.shared.registerForRemoteNotifications()
    }
}
