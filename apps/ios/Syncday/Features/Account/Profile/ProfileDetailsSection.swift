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
            NavigationLink {
                ChangeEmailScreen()
            } label: {
                LabeledContent("Email", value: account.email ?? "—")
            }
            if account.emailVerified {
                LabeledContent("Email status", value: String(localized: "Confirmed"))
            } else {
                ActionRow("Email status", detail: String(localized: "Not confirmed"), action: resendConfirmation)
                    .disabled(isBusy)
            }
            LabeledContent("Plan", value: entitlements.isPro ? String(localized: "Pro") : String(localized: "Free"))
        } header: {
            Text("Account")
        } footer: {
            if !account.emailVerified {
                Text("Confirm your email to accept group invitations sent to it. Tap Email status to get a new confirmation link.")
            }
        }
        .themedRows()
    }
}
