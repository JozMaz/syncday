import SyncdayUI
import SwiftUI

struct AuthHeader: View {
    @Environment(\.theme) private var theme
    let mode: AuthScreen.Mode

    var body: some View {
        VStack(spacing: Spacing.lg) {
            Image(systemName: "calendar.day.timeline.left")
                .font(.system(size: 32, weight: .semibold))
                .foregroundStyle(theme.accentText)
                .frame(width: 64, height: 64)
                .background(theme.accentSoft, in: .rect(cornerRadius: Radius.lg))
                .symbolEffect(.bounce, value: mode)
            VStack(spacing: Spacing.sm) {
                Text(title)
                    .textVariant(.title)
                    .foregroundStyle(theme.text)
                    .contentTransition(.opacity)
                if let subtitle {
                    Text(subtitle)
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                        .transition(.opacity)
                }
            }
            .multilineTextAlignment(.center)
        }
    }

    private var title: LocalizedStringKey {
        switch mode {
        case .register: "Create your account"
        case .signIn: "Welcome back"
        case .forgot: "Reset your password"
        }
    }

    private var subtitle: LocalizedStringKey? {
        switch mode {
        case .register: "Keep your plans in sync across your devices and share them with the people you plan with."
        case .signIn: "Pick up your plans right where you left them."
        case .forgot: nil
        }
    }
}
