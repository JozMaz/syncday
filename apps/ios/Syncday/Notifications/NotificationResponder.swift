import SyncdayCore
import SyncdayData
import Foundation
import UserNotifications

/// Shows notifications while the app is open and acts on the ones chosen: a
/// habit's button logs the amount it offered, the evening review's moves the
/// leftovers on, and a tap opens what the notification is about.
final class NotificationResponder: NSObject, UNUserNotificationCenterDelegate {
    private let environment: AppEnvironment

    init(environment: AppEnvironment) {
        self.environment = environment
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .list, .sound]
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse
    ) async {
        let action = response.actionIdentifier
        let data = (response.notification.request.content.userInfo as? [String: Any] ?? [:])
            .compactMapValues { $0 as? String }
        // Reminders the server relays carry the same data as ones the phone schedules.
        let remote = response.notification.request.trigger is UNPushNotificationTrigger && data["kind"] == nil
        await handle(action: action, data: data, remote: remote)
    }

    @MainActor
    private func handle(action: String, data: [String: String], remote: Bool) async {
        switch action {
        case NotificationCategories.logAction:
            await logHabit(data)
        case NotificationCategories.carryAction:
            await carryOver(data)
        case UNNotificationDefaultActionIdentifier:
            await open(data, remote: remote)
        default:
            return
        }
    }

    @MainActor
    private func logHabit(_ data: [String: String]) async {
        guard let habitId = data["habitId"], let amount = data["amount"].flatMap(Int.init) else { return }
        let database = environment.database
        guard let habit = try? await HabitRepository(database).find(habitId) else { return }
        let now = Date.now
        try? await HabitLogRepository(database).log(
            habit, on: today(in: .current, now: now), minute: minuteOfDay(in: .current, now: now), amount: amount
        )
        await environment.notifications.refresh()
    }

    @MainActor
    private func carryOver(_ data: [String: String]) async {
        guard let date = data["date"].flatMap(LocalDate.init(parsing:)) else { return }
        let now = Date.now
        let moment = Moment(date: today(in: .current, now: now), minute: minuteOfDay(in: .current, now: now))
        _ = try? await PlanningRepository(environment.database).carryOver(from: date, to: date.adding(days: 1), now: moment)
        await environment.notifications.refresh()
    }

    @MainActor
    private func open(_ data: [String: String], remote: Bool) async {
        let router = environment.router
        let now = today(in: .current)
        if remote {
            await environment.sync.syncNow()
            if let route = PushRoute(data) { router.open(route, today: now) }
            return
        }
        switch data["kind"].flatMap(NotificationKind.init(rawValue:)) {
        case .event:
            guard let ruleId = data["ruleId"] else { return }
            router.tab = .today
            router.present(.event(ruleId: ruleId, date: data["date"].flatMap(LocalDate.init(parsing:)) ?? now))
        case .focus:
            router.present(.focus(nil))
        case .habit, .digest, .nudge, nil:
            router.sheet = nil
            router.tab = .today
        }
    }
}
