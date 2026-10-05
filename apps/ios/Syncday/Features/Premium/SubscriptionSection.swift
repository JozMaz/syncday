import SyncdayData
import SyncdayUI
import StoreKit
import SwiftUI

/// The plan in Settings: upgrade on the free plan, manage it on Pro, and the
/// store's restore and redeem either way.
struct SubscriptionSection: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    @State private var actions = PurchaseActions()
    @State private var isManaging = false

    var body: some View {
        Section("Subscription") {
            LabeledContent("Plan") {
                if entitlements.isPro { ProBadge() } else { Text("Free") }
            }
            if !entitlements.isPro {
                ActionRow("Upgrade to Pro") { router.present(.paywall(nil)) } trailing: {
                    Image(systemName: "crown.fill")
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(theme.accent)
                        .symbolMotion(.bounce)
                }
            }
            if entitlements.store.isEnabled {
                if entitlements.isPro {
                    ActionRow("Manage subscription") { isManaging = true }
                }
                ActionRow("Restore purchases", showsChevron: false) {
                    Task { _ = await actions.restore(store: entitlements.store, session: session) }
                }
                .disabled(actions.isBusy)
                RedeemCodeButton(asRow: true)
            }
        }
        .themedRows()
        .manageSubscriptionsSheet(isPresented: $isManaging)
        .purchaseFailureAlert(actions)
    }
}
