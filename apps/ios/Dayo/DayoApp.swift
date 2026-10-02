import SwiftUI

@main
struct DayoApp: App {
    @State private var environment = AppEnvironment.live()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(environment)
                .environment(environment.session)
                .environment(environment.sync)
                .environment(environment.router)
                .environment(environment.entitlements)
                .environment(environment.directory)
        }
    }
}
