import SwiftUI

extension View {
    /// Opens the paywall once the app proper is on screen, when onboarding was
    /// asked to show Pro before there was anywhere to show it.
    func pendingPaywall() -> some View {
        modifier(PendingPaywall())
    }
}

private struct PendingPaywall: ViewModifier {
    /// Set by onboarding.
    static let key = "onboarding.pendingPaywall"

    @Environment(Router.self) private var router
    @AppStorage(Self.key) private var pending = false

    func body(content: Content) -> some View {
        content.task {
            guard pending else { return }
            pending = false
            router.present(.paywall(nil))
        }
    }
}
