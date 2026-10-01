import AuthenticationServices
import DayoData
import DayoUI
import SwiftUI

struct AuthScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @Environment(\.colorScheme) private var colorScheme
    @State private var mode = EmailAuthForm.Mode.register
    @State private var appleError: String?

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                header
                SignInWithAppleButton(.continue) { request in
                    request.requestedScopes = [.fullName, .email]
                } onCompletion: { result in
                    Task { await signInWithApple(result) }
                }
                .signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)
                .frame(height: 50)
                .clipShape(.rect(cornerRadius: Radius.md))
                if let appleError {
                    Text(appleError).textVariant(.caption).foregroundStyle(theme.danger)
                }
                divider
                EmailAuthForm(mode: $mode)
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.xxl)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(theme.bg)
    }

    private var header: some View {
        VStack(spacing: Spacing.md) {
            Image(systemName: "calendar.day.timeline.left")
                .font(.system(size: 30, weight: .semibold))
                .foregroundStyle(theme.onAccent)
                .frame(width: 64, height: 64)
                .background(theme.accent, in: .rect(cornerRadius: Radius.lg))
                .glow(theme.accent)
            Text(mode == .register ? "Create your account" : "Welcome back")
                .textVariant(.display)
                .multilineTextAlignment(.center)
            if mode == .register {
                Text("Your schedule syncs to your account, and a group needs a name to put next to what you add.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
            }
        }
    }

    private var divider: some View {
        HStack(spacing: Spacing.md) {
            Rectangle().fill(theme.separator).frame(height: 1)
            Text("or").textVariant(.caption).foregroundStyle(theme.textTertiary)
            Rectangle().fill(theme.separator).frame(height: 1)
        }
    }

    private func signInWithApple(_ result: Result<ASAuthorization, any Error>) async {
        appleError = nil
        switch result {
        case .success(let authorization):
            guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                  let token = credential.identityToken.flatMap({ String(data: $0, encoding: .utf8) })
            else { return }
            do {
                let account = try await environment.auth.signInWithApple(
                    identityToken: token, firstName: credential.fullName?.givenName, lastName: credential.fullName?.familyName
                )
                session.adopt(account)
            } catch {
                appleError = error.userMessage
            }
        case .failure(let error):
            if (error as? ASAuthorizationError)?.code != .canceled { appleError = error.userMessage }
        }
    }
}
