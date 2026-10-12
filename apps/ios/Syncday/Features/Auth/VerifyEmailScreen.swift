import SyncdayData
import SyncdayUI
import SwiftUI

/// Confirms the signed-in account's own address from the link in a
/// verification email. Nothing is sent until the person says so, and the server
/// only confirms the address of the account asking, so the link does nothing
/// for anyone else who opens it.
struct VerifyEmailScreen: View {
    private enum Status { case asking, working, done, failed }

    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var status = Status.asking
    @State private var message: String?
    let token: String

    var body: some View {
        EmailLinkSheet(title: "Confirm your address") {
            if let account = session.account {
                Text(statusText(account)).textVariant(.body).foregroundStyle(theme.text)
                FormError(message: message)
                if status == .asking || status == .working, !account.emailVerified {
                    FilledButton("Confirm", isBusy: status == .working, action: verify)
                } else {
                    FilledButton("Done") { dismiss() }
                }
            } else {
                Text("Sign in first, then open the link in the email again.").textVariant(.body).foregroundStyle(theme.text)
                FilledButton("Done") { dismiss() }
            }
        }
        .animation(.snappy, value: status)
        .sensoryFeedback(trigger: status) { _, next in
            switch next {
            case .asking, .working: nil
            case .done: .success
            case .failed: .error
            }
        }
    }

    private func statusText(_ account: Account) -> String {
        let email = account.email ?? ""
        switch status {
        case .asking, .working:
            return account.emailVerified
                ? String(localized: "\(email) is already confirmed.")
                : String(localized: "Confirm \(email) as the address for your Syncday account?")
        case .done: return String(localized: "Your address is confirmed. You can now be invited to groups by email.")
        case .failed: return String(localized: "That link has expired, was already used, or is for another account.")
        }
    }

    /// Once per token: running it again would spend a link already spent.
    private func verify() {
        guard status == .asking else { return }
        status = .working
        message = nil
        Task {
            do {
                let account = try await environment.accountEndpoints.verifyEmail(token: token)
                if account.id == session.viewerId { session.adopt(account) }
                status = .done
            } catch {
                message = error.userMessage
                status = .failed
            }
        }
    }
}
