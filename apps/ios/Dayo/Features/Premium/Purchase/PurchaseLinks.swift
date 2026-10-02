import DayoData
import DayoUI
import SwiftUI

/// Restore and redeem under the plans, then the renewal terms.
struct PurchaseLinks: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let actions: PurchaseActions

    var body: some View {
        VStack(spacing: Spacing.md) {
            Button("Restore purchases") {
                Task {
                    if await actions.restore(store: entitlements.store, session: session) { dismiss() }
                }
            }
            RedeemCodeButton()
            Text("Renews automatically until cancelled. Cancel any time in Settings.")
                .textVariant(.caption)
                .foregroundStyle(theme.textTertiary)
                .multilineTextAlignment(.center)
        }
        .textVariant(.callout)
        .tint(theme.accent)
        .disabled(actions.isBusy)
    }
}
