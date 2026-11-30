import BackgroundTasks
import SyncdayCore
import SyncdayData
import UIKit
import UserNotifications

/// The parts of the app that run without a screen: notification actions,
/// remote notifications and the background refresh.
final class AppDelegate: NSObject, UIApplicationDelegate {
    static let refreshTask = "com.josh.Syncday.refresh"
    /// Keeps the rolling notification window moving even when the app is never opened.
    static let refreshInterval: TimeInterval = 12 * 60 * 60

    let environment = AppEnvironment.live()
    private lazy var responder = NotificationResponder(environment: environment)

    func application(
        _ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        UNUserNotificationCenter.current().delegate = responder
        environment.healthSteps.observe()
        // On the main queue: the handler belongs to the main actor, and run on
        // the scheduler's own queue it stopped the app the moment it started.
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Self.refreshTask, using: .main) { [environment] task in
            Self.scheduleRefresh()
            let work = Task { @MainActor in
                // Pull first, so a goal set on another phone is scheduled here without opening the app.
                await environment.sync.syncNow()
                await environment.notifications.refresh()
                task.setTaskCompleted(success: true)
            }
            task.expirationHandler = { @Sendable in work.cancel() }
        }
        return true
    }

    static func scheduleRefresh() {
        let request = BGAppRefreshTaskRequest(identifier: refreshTask)
        request.earliestBeginDate = Date(timeIntervalSinceNow: refreshInterval)
        try? BGTaskScheduler.shared.submit(request)
    }

    /// Once the server knows the token it can take over the reminders that replace each other.
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        guard let accountId = environment.session.viewerId else { return }
        Task { [environment] in
            try? await environment.pushTokens.save(deviceToken: deviceToken, accountId: accountId)
            await environment.notifications.refresh()
        }
    }

    /// A server notification means the account changed somewhere: pull it in.
    func application(
        _ application: UIApplication, didReceiveRemoteNotification userInfo: [AnyHashable: Any]
    ) async -> UIBackgroundFetchResult {
        await environment.sync.syncNow()
        await environment.notifications.refresh()
        return .newData
    }
}
