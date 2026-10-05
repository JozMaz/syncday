import SyncdayData
import SwiftUI

extension View {
    /// Shows the paywall once the app proper opens, when onboarding asked to see
    /// Pro (`entitlements.pendingPaywall.request()`) before there was anywhere
    /// to show it.
    func pendingPaywall() -> some View {
        modifier(PendingPaywallModifier())
    }
}

private struct PendingPaywallModifier: ViewModifier {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Router.self) private var router

    func body(content: Content) -> some View {
        content.task {
            if entitlements.pendingPaywall.take() { router.present(.paywall(nil)) }
        }
    }
}
