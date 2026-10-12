import SyncdayData
import SyncdayUI
import SwiftUI

/// Opened from the link sent to a new address: moves the signed-in account to
/// it. The server only lets the account that asked for the change use the link.
struct ConfirmEmailChangeScreen: View {
    private enum Status { case asking, working, done, failed }

    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var status = Status.asking
    @State private var message: String?
    let token: String

    var body: some View {
        EmailLinkSheet(title: "Change email") {
            if let account = session.account {
                Text(statusText(account)).textVariant(.body).foregroundStyle(theme.text)
                FormError(message: message)
                if status == .asking || status == .working {
                    FilledButton("Change email", isBusy: status == .working, action: confirm)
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
        switch status {
        case .asking, .working: String(localized: "Make the address this link was sent to the email for your Syncday account?")
        case .done: String(localized: "Done. Your email is now \(account.email ?? "")")
        case .failed: String(localized: "Your email wasn't changed.")
        }
    }

    /// Once per token: running it again would spend a link already spent.
    private func confirm() {
        guard status == .asking else { return }
        status = .working
        message = nil
        Task {
            do {
                let account = try await environment.accountEndpoints.confirmEmailChange(token: token)
                if account.id == session.viewerId { session.adopt(account) }
                status = .done
            } catch {
                message = error.userMessage
                status = .failed
            }
        }
    }
}
