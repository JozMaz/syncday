import SyncdayData
import SyncdayUI
import SwiftUI

/// The address and plan behind the account. An unconfirmed address can ask
/// for its link again from here.
struct ProfileDetailsSection: View {
    @Environment(Entitlements.self) private var entitlements
    let account: Account
    let isBusy: Bool
    let resendConfirmation: () -> Void

    var body: some View {
        Section {
            LabeledContent("Email", value: account.email ?? "—")
            if account.emailVerified {
                LabeledContent("Address", value: String(localized: "Verified"))
            } else {
                ActionRow("Address", detail: String(localized: "Not verified"), action: resendConfirmation)
                    .disabled(isBusy)
            }
            LabeledContent("Plan", value: entitlements.isPro ? String(localized: "Pro") : String(localized: "Free"))
        } header: {
            Text("Account")
        } footer: {
            if !account.emailVerified {
                Text("Apple vouches for the address it shares; one typed in has to be confirmed. Until then this account cannot accept a group invitation sent to it — a share link still works. Tap the row above to send the link again.")
            }
        }
        .themedRows()
    }
}
