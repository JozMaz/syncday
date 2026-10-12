import SyncdayData
import SyncdayUI
import SwiftUI

/// Restore and redeem under the plans, then the renewal terms.
struct PurchaseLinks: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @Environment(\.theme) private var theme
    let actions: PurchaseActions

    var body: some View {
        VStack(spacing: Spacing.xs) {
            TextLink("Restore purchases") {
                Task {
                    if await actions.restore(store: entitlements.store, session: session) { dismiss() }
                }
            }
            RedeemCodeButton()
            Text("Renews automatically until cancelled. Cancel any time in Settings.")
                .textVariant(.caption)
                .foregroundStyle(theme.textTertiary)
                .multilineTextAlignment(.center)
                .padding(.top, Spacing.sm)
            HStack(spacing: Spacing.md) {
                TextLink("Terms of Use", emphasis: .quiet) { openURL(LegalLink.terms.url) }
                TextLink("Privacy Policy", emphasis: .quiet) { openURL(LegalLink.privacy.url) }
            }
        }
        .disabled(actions.isBusy)
    }
}
