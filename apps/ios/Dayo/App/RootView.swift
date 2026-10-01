import DayoData
import SwiftUI

/// Signed out, half-onboarded, or in: each step is a screen of its own, and the
/// app proper only appears once the account is complete.
struct RootView: View {
    @Environment(Session.self) private var session

    var body: some View {
        ThemedRoot {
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
        .animation(.default, value: session.account?.id)
        .animation(.default, value: session.account?.onboarded)
        .animation(.default, value: session.account?.accountType)
    }
}
