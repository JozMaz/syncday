import SyncdayData
import SwiftUI

/// Signed out, half-onboarded, or in: each step is a screen of its own, and the
/// app proper only appears once the account is complete.
struct RootView: View {
    @Environment(Session.self) private var session
    @Environment(Router.self) private var router
    @Environment(AppEnvironment.self) private var environment

    var body: some View {
        ThemedRoot {
            // Set outside the sheet host, so sheets such as Focus see them too.
            screen
                .sheetHost(router)
                .onOpenURL(perform: router.handle)
                .environment(\.focusLiveActivity, LiveTimers())
                .environment(\.lockScreenTimers, LiveTimers())
                .environment(\.focusReminders, SchedulerFocusReminders(scheduler: environment.notifications))
        }
        .onChange(of: session.account?.id) { _, id in
            if id == nil { Task { await environment.notifications.clear() } }
        }
        .animation(.default, value: session.account?.id)
        .animation(.default, value: session.account?.onboarded)
        .animation(.default, value: session.account?.accountType)
    }

    @ViewBuilder
    private var screen: some View {
        switch session.account {
        case nil:
            AuthScreen()
        case let account? where !account.onboarded:
            ProfileSetupScreen()
        case let account? where account.accountType == nil:
            AccountTypeScreen()
        case .some:
            MainTabs()
        }
    }
}
