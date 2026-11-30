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

    // The completion-handler forms on purpose: the async ones hand the answer
    // back from a background thread, and iOS, waking the app from the Lock
    // Screen, stops it dead for that.
    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .list, .sound])
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
        withCompletionHandler completionHandler: @escaping () -> Void
    ) {
        let action = response.actionIdentifier
        let data = (response.notification.request.content.userInfo as? [String: Any] ?? [:])
            .compactMapValues { $0 as? String }
        // Reminders the server relays carry the same data as ones the phone schedules.
        let remote = response.notification.request.trigger is UNPushNotificationTrigger && data["kind"] == nil
        let done = MainThreadCompletion(completionHandler)
        Task { @MainActor in
            await handle(action: action, data: data, remote: remote)
            done.call()
        }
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

/// A completion handler UIKit gave us, carried to the main actor and called
/// there, which is where UIKit expects to hear back.
nonisolated private struct MainThreadCompletion: @unchecked Sendable {
    private let completion: () -> Void

    init(_ completion: @escaping () -> Void) {
        self.completion = completion
    }

    @MainActor func call() {
        completion()
    }
}
