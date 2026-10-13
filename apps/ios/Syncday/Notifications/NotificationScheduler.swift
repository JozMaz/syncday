import SyncdayCore
import SyncdayData
import Foundation
import GRDB
import UserNotifications

/// Keeps the device's pending notifications in step with the plan. iOS holds
/// at most 64, so the plan is a rolling window and is redone whenever the data
/// behind it changes, on foreground, and from the background refresh.
@MainActor
final class NotificationScheduler {
    private static let fingerprintKey = "notifications.fingerprint"
    /// Requests this scheduler does not own, such as an announcement shown at
    /// once or the reminder before a free trial ends.
    private static let foreignPrefixes = ["note:", "trial:"]

    private let database: AppDatabase
    private let session: Session
    private let entitlements: Entitlements
    private let focus: RunningFocusStore
    private let storage: any KeyValueStore
    private let center = UNUserNotificationCenter.current()

    init(database: AppDatabase, session: Session, entitlements: Entitlements, storage: any KeyValueStore) {
        self.database = database
        self.session = session
        self.entitlements = entitlements
        self.focus = RunningFocusStore(storage)
        self.storage = storage
    }

    /// Asks for permission only when `asking`, which callers pass from an
    /// explicit choice such as saving reminders; a launch-time prompt reads as spam.
    func refresh(asking: Bool = false, now: Date = .now) async {
        guard session.viewerId != nil else { return }
        let context = NotificationContext(
            viewerId: session.viewerId, plan: entitlements.plan, focus: focus.read(), now: now
        )
        guard let (plan, habits) = try? await database.reader.read({ db in
            (try NotificationPlanner.plan(db, context), try NotificationPlanner.habits(db))
        }) else { return }
        guard await isAllowed(asking: asking) else { return }

        center.setNotificationCategories(NotificationCategories.all(for: habits))
        let fingerprint = planFingerprint(plan)
        guard storage.string(forKey: Self.fingerprintKey) != fingerprint else { return }

        await removeOwnPending()
        for item in plan {
            try? await center.add(request(for: item))
        }
        storage.set(fingerprint, forKey: Self.fingerprintKey)
    }

    /// Signing out must not leave the last account's reminders behind, nor
    /// what the delivered ones said in Notification Centre.
    func clear() async {
        center.removeAllPendingNotificationRequests()
        center.removeAllDeliveredNotifications()
        storage.set(nil as String?, forKey: Self.fingerprintKey)
    }

    private func isAllowed(asking: Bool) async -> Bool {
        let settings = await center.notificationSettings()
        switch settings.authorizationStatus {
        case .authorized, .provisional, .ephemeral: return true
        case .notDetermined where asking:
            return (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
        default: return false
        }
    }

    private func removeOwnPending() async {
        let ids = await center.pendingNotificationRequests().map(\.identifier).filter { id in
            !Self.foreignPrefixes.contains { id.hasPrefix($0) }
        }
        center.removePendingNotificationRequests(withIdentifiers: ids)
    }

    private func request(for item: PlannedNotification) -> UNNotificationRequest {
        let content = UNMutableNotificationContent()
        content.title = item.title
        content.body = item.body
        content.sound = .default
        content.threadIdentifier = item.kind.rawValue
        if let category = item.categoryId { content.categoryIdentifier = category }
        content.userInfo = item.data.merging(["kind": item.kind.rawValue]) { current, _ in current }
        let interval = max(1, item.fireAt.timeIntervalSinceNow)
        return UNNotificationRequest(
            identifier: item.id, content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
        )
    }
}
