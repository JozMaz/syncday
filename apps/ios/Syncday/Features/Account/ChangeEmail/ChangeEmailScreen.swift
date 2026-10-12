import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// A new address for the account. It only takes over once the link sent to it
/// is opened, and asking needs the password or Apple, so neither a typo nor an
/// unlocked phone can move the account to someone else's inbox.
struct ChangeEmailScreen: View {
    private enum Field { case email, password }

    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var email = ""
    @State private var password = ""
    @State private var isBusy = false
    @State private var error: String?
    @State private var sentTo: String?
    @SwiftUI.FocusState private var focus: Field?

    /// The same proof deleting the account asks for.
    private var usesApple: Bool { session.account?.signsInWithApple == true }
    private var address: String { normaliseEmail(email) }
    private var canSubmit: Bool { isEmail(address) && (usesApple || !password.isEmpty) && !isBusy }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                if let sentTo {
                    ChangeEmailSent(address: sentTo).transition(.opacity)
                } else {
                    form
                }
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.lg)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(theme.bg)
        .navigationTitle("Change email")
        .navigationBarTitleDisplayMode(.inline)
        .animation(.snappy, value: sentTo)
        .animation(.snappy, value: error)
        .animation(.snappy, value: focus)
        .onAppear { focus = .email }
    }

    @ViewBuilder
    private var form: some View {
        if let current = session.account?.email {
            Text("Your email is \(current). We'll send a link to the new one, and nothing changes until you open it on this iPhone.")
                .textVariant(.body)
                .foregroundStyle(theme.textSecondary)
        }
        EmailField(label: "New email", text: $email, error: nil)
            .focused($focus, equals: .email)
            .submitLabel(usesApple ? .send : .next)
            .onSubmit { if usesApple { submit() } else { focus = .password } }
        if focus != .email { EmailSuggestionLink(email: $email) }
        if !usesApple {
            PasswordField(label: "Password", text: $password, error: nil)
                .focused($focus, equals: .password)
                .submitLabel(.send)
                .onSubmit(submit)
        }
        FormError(message: error)
        FilledButton("Send link", isBusy: isBusy, action: submit).disabled(!canSubmit)
        if usesApple {
            Text("You'll confirm it's you with Apple first.").textVariant(.caption).foregroundStyle(theme.textTertiary)
        }
    }

    private func submit() {
        guard canSubmit else { return }
        focus = nil
        let address = address
        Task {
            isBusy = true
            defer { isBusy = false }
            error = nil
            do {
                guard let proof = try await proof() else { return }
                if try await environment.accountEndpoints.requestEmailChange(to: address, proof: proof) {
                    sentTo = address
                } else {
                    error = String(localized: "The email couldn't be sent right now. Try again later.")
                }
            } catch {
                self.error = error.isRefusedProof
                    ? usesApple ? String(localized: "Apple couldn't confirm it's you. Try again.") : String(localized: "That password isn't right.")
                    : error.userMessage
            }
        }
    }

    /// Nil when the person backs out of the Apple sheet.
    private func proof() async throws -> IdentityProof? {
        guard usesApple else { return .password(password) }
        return try await AppleReauthorization.authorizationCode().map { .apple(authorizationCode: $0) }
    }
}

private struct ChangeEmailSent: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let address: String

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Image(systemName: "envelope.badge.fill")
                .font(.system(size: 40, weight: .semibold))
                .foregroundStyle(theme.accent)
                .symbolEffect(.bounce, options: .nonRepeating)
            Text("Check your inbox").textVariant(.title).foregroundStyle(theme.text)
            Text("We sent a link to \(address). Open it on this iPhone to finish. Until then, your email stays as it is.")
                .textVariant(.body)
                .foregroundStyle(theme.textSecondary)
            FilledButton("Done") { dismiss() }
                .padding(.top, Spacing.sm)
        }
        .sensoryFeedback(.success, trigger: address)
    }
}
