import Foundation
import UserNotifications

/// A heads-up two days before a free trial turns into a paid plan, so nobody
/// is charged by surprise. The App Store needs a cancellation at least a day
/// before the end, which leaves a day to decide.
enum TrialReminder {
    static let id = "trial:ending"
    private static let lead: TimeInterval = 2 * 24 * 60 * 60

    /// Nil, or a trial that will not renew, takes the reminder away.
    static func schedule(endingAt end: Date?, now: Date = .now) async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [id])
        guard let end, end.addingTimeInterval(-lead) > now.addingTimeInterval(60) else { return }
        guard await center.notificationSettings().authorizationStatus == .authorized else { return }

        let content = UNMutableNotificationContent()
        content.title = String(localized: "Your Pro trial ends in 2 days")
        content.body = String(localized: "After that, Pro carries on as your paid plan. To stop it, cancel in Settings under your Apple Account, then Subscriptions.")
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: end.addingTimeInterval(-lead).timeIntervalSince(now), repeats: false)
        try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
    }
}
