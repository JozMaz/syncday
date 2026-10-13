import SwiftUI

@main
struct SyncdayApp: App {
    /// Owns the environment, so a notification action handled in the
    /// background reaches the same services as the UI.
    @UIApplicationDelegateAdaptor private var appDelegate: AppDelegate

    var body: some Scene {
        let environment = appDelegate.environment
        WindowGroup {
            RootView()
                .environment(environment)
                .environment(environment.session)
                .environment(environment.sync)
                .environment(environment.router)
                .environment(environment.entitlements)
                .environment(environment.directory)
                .environment(environment.calendar)
        }
    }
}
