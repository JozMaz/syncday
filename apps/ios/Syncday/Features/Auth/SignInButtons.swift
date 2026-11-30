import AuthenticationServices
import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The provider sign-in, built in one place so onboarding and any later
/// re-authentication cannot drift apart. Apple makes no distinction between
/// signing up and signing in: the first time through creates the account.
struct SignInButtons: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var error: String?
    @State private var isBusy = false

    var body: some View {
        VStack(spacing: Spacing.md) {
            SignInWithAppleButton(.continue) { request in
                // A fresh one per request; Apple gets its hash, the server the raw value.
                request.requestedScopes = [.fullName, .email]
                request.nonce = AppleNonceLedger.shared.fresh().hashed
            } onCompletion: { result in
                Task { await complete(result) }
            }
            .signInWithAppleButtonStyle(theme.scheme == .dark ? .white : .black)
            .id(theme.scheme)
            .frame(height: 50)
            .clipShape(.rect(cornerRadius: Radius.md))
            .disabled(isBusy)
            .opacity(isBusy ? 0.6 : 1)
            .overlay { if isBusy { ProgressView() } }
            FormError(message: error, alignment: .center)
        }
        .animation(.snappy, value: error)
    }

    private func complete(_ result: Result<ASAuthorization, any Error>) async {
        error = nil
        switch result {
        case .success(let authorization):
            guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
                  let token = credential.identityToken.flatMap({ String(data: $0, encoding: .utf8) }),
                  let nonce = AppleNonceLedger.shared.nonce(for: token)
            else {
                error = String(localized: "Apple couldn't confirm it's you. Try again.")
                return
            }
            isBusy = true
            defer { isBusy = false }
            do {
                session.adopt(try await environment.auth.signInWithApple(AppleSignIn(
                    identityToken: token, nonce: nonce.raw,
                    authorizationCode: credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) },
                    user: credential.user, firstName: credential.fullName?.givenName,
                    lastName: credential.fullName?.familyName
                )))
            } catch {
                self.error = error.userMessage
            }
        case .failure(let failure):
            if (failure as? ASAuthorizationError)?.code != .canceled { error = failure.userMessage }
        }
    }
}
