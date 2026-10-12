import SyncdayUI
import SwiftUI

/// One screen for signing up and signing in. Only the address-and-password path
/// needs two forms, so switching changes those and leaves Apple alone.
struct AuthScreen: View {
    enum Mode { case register, signIn, forgot }

    @Environment(\.theme) private var theme
    @State private var mode = Mode.register

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                AuthHeader(mode: mode)
                switch mode {
                case .forgot:
                    ForgotPasswordForm { mode = .signIn }
                        .transition(.blurReplace)
                case .register, .signIn:
                    SignInButtons()
                    AuthDivider()
                    Group {
                        if mode == .register {
                            RegisterForm()
                        } else {
                            SignInForm { mode = .forgot }
                        }
                    }
                    .transition(.blurReplace)
                    TextLink(mode == .register ? "Already have an account? Sign in" : "New here? Create an account") {
                        mode = mode == .register ? .signIn : .register
                    }
                    ConsentNote()
                }
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.xl)
            .animation(.smooth, value: mode)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(theme.bg)
    }
}
