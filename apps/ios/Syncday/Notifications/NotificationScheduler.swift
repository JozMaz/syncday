import SyncdayCore
import SyncdayData
import Foundation
import GRDB
import UserNotifications

/// Keeps the device's notifications in step with the plan. iOS holds at most
/// 64 pending, so the plan is a rolling window and is redone whenever the data
/// behind it changes, on foreground, and from the background refresh.
///
/// Reminders that replace each other (the day's plan, each habit) go to the
/// server, which sends them as pushes: only a push can take the place of the
/// one before it. Without a push token, or when the server cannot take them,
/// the phone schedules them itself.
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
    private let pushTokens: PushTokenEndpoints
    private let reminders: ReminderEndpoints
    private let config: ConfigEndpoints
    private let center = UNUserNotificationCenter.current()

    init(
        database: AppDatabase, session: Session, entitlements: Entitlements, storage: any KeyValueStore,
        pushTokens: PushTokenEndpoints, reminders: ReminderEndpoints, config: ConfigEndpoints
    ) {
        self.database = database
        self.session = session
        self.entitlements = entitlements
        self.focus = RunningFocusStore(storage)
        self.storage = storage
        self.pushTokens = pushTokens
        self.reminders = reminders
        self.config = config
    }

    /// Asks for permission only when `asking`, which callers pass from an
    /// explicit choice such as saving reminders; a launch-time prompt reads as spam.
    func refresh(asking: Bool = false, now: Date = .now) async {
        guard let viewerId = session.viewerId else { return }
        let language = Bundle.main.preferredLocalizations.first ?? "en"
        let context = NotificationContext(
            viewerId: viewerId, plan: entitlements.plan, focus: focus.read(), nudge: NudgeStore(storage).active(),
            reminderWording: ReminderTextStore(storage).wording(for: language), language: language, now: now
        )
        guard let (plan, habits) = try? await database.reader.read({ db in
            (try NotificationPlanner.plan(db, context), try NotificationPlanner.habits(db))
        }) else { return }
        guard await isAllowed(asking: asking) else { return }

        center.setNotificationCategories(NotificationCategories.all(for: habits))
        await pruneDelivered()
        let token = pushTokens.token(for: viewerId)
        // The words count too: a nudge reworded in the admin keeps its id and time.
        let worded = plan.map { note in
            var copy = note
            copy.id = "\(note.id)|\(note.title)|\(note.body)"
            return copy
        }
        let fingerprint = "\(planFingerprint(worded)):\(token ?? "phone")"
        guard storage.string(forKey: Self.fingerprintKey) != fingerprint else { return }

        let onServer = await send(plan, token: token)
        await removeOwnPending()
        for item in plan where !(onServer && item.slot != nil) {
            try? await center.add(request(for: item))
        }
        // A plan the server could not take is offered again on the next refresh.
        if onServer || token == nil { storage.set(fingerprint, forKey: Self.fingerprintKey) }
    }

    /// Fetches what the admin last set (the morning nudge, the wording of
    /// reminders) and plans again only when it changed. Offline, the last known stays.
    func updateConfig() async {
        guard session.viewerId != nil, let latest = try? await config.load() else { return }
        let nudges = NudgeStore(storage)
        let texts = ReminderTextStore(storage)
        guard nudges.config() != latest.emptyDayNudge || texts.read() != latest.eventReminder else { return }
        nudges.write(latest.emptyDayNudge)
        texts.write(latest.eventReminder)
        await refresh()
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

    private func send(_ plan: [PlannedNotification], token: String?) async -> Bool {
        guard let token else { return false }
        return (try? await reminders.upload(plan, token: token, deviceId: DeviceIdentity(storage).id())) != nil
    }

    /// Keeps only the newest delivered notification in each slot. Pushes
    /// replace each other by themselves; this catches the ones the phone
    /// scheduled, whenever the app gets a moment.
    private func pruneDelivered() async {
        var kept = Set<String>()
        let stale = await center.deliveredNotifications()
            .sorted { $0.date > $1.date }
            .filter { note in
                guard let slot = note.request.content.userInfo["slot"] as? String else { return false }
                return !kept.insert(slot).inserted
            }
            .map(\.request.identifier)
        if !stale.isEmpty { center.removeDeliveredNotifications(withIdentifiers: stale) }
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
        var info = item.data.merging(["kind": item.kind.rawValue]) { current, _ in current }
        if let slot = item.slot { info["slot"] = slot }
        content.userInfo = info
        let interval = max(1, item.fireAt.timeIntervalSinceNow)
        return UNNotificationRequest(
            identifier: item.id, content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
        )
    }
}
