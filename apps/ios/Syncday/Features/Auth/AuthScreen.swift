import SyncdayUI
import SwiftUI

/// One screen for signing up and signing in. Only the address-and-password path
/// needs two forms, so switching changes those and leaves Apple alone.
struct AuthScreen: View {
    enum Mode { case register, signIn, forgot }

    @Environment(\.theme) private var theme
    /// Someone who has signed in here before is most likely back to sign in again.
    @State private var mode = ReturningDevice.hasSignedIn ? Mode.signIn : Mode.register
    /// The icon on the Home Screen, whose colour the whole screen takes.
    private let icon = AppIconChoice.current

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                AuthHeader(mode: mode, icon: icon)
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
        .background(alignment: .top) { AuthGlow(color: icon.backgroundColor) }
        .themedBackground()
        .iconTinted(icon)
    }
}
