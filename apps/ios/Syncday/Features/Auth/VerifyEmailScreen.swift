import SyncdayData
import SyncdayUI
import SwiftUI

/// Confirms an address from the link in a verification email. The link may be
/// opened anywhere, so the result is only adopted when it is this device's account.
struct VerifyEmailScreen: View {
    private enum Status { case working, done, failed }

    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @State private var status = Status.working
    @State private var message: String?
    let token: String

    var body: some View {
        EmailLinkSheet(title: "Confirming your address") {
            HStack(spacing: Spacing.md) {
                if status == .working { ProgressView() }
                Text(statusText).textVariant(.body)
            }
            FormError(message: message)
            if status != .working {
                FilledButton("Done") { dismiss() }
            }
        }
        .animation(.snappy, value: status)
        .sensoryFeedback(trigger: status) { _, next in
            switch next {
            case .working: nil
            case .done: .success
            case .failed: .error
            }
        }
        .task(id: token) { await verify() }
    }

    private var statusText: LocalizedStringKey {
        switch status {
        case .working: "One moment…"
        case .done: "Your address is confirmed. You can now be invited to groups by email."
        case .failed: "That link has expired or was already used."
        }
    }

    /// Once per token: running it again would spend a link already spent.
    private func verify() async {
        guard status == .working else { return }
        do {
            let account = try await environment.accountEndpoints.verifyEmail(token: token)
            if session.account?.id == account.id { session.adopt(account) }
            status = .done
        } catch {
            message = error.userMessage
            status = .failed
        }
    }
}
