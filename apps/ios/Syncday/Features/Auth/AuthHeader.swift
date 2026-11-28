import SyncdayUI
import SwiftUI

struct AuthHeader: View {
    @Environment(\.theme) private var theme
    let mode: AuthScreen.Mode
    let icon: AppIconChoice

    var body: some View {
        VStack(spacing: Spacing.lg) {
            AuthMark(icon: icon, mode: mode)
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

/// The app icon, its blocks growing into place on arrival and the whole mark
/// giving a small bounce when the form changes.
private struct AuthMark: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var blocks: CGFloat = 0
    let icon: AppIconChoice
    let mode: AuthScreen.Mode

    var body: some View {
        SyncdayMark(choice: icon, size: 84, blocks: reduceMotion ? 1 : blocks)
            .glow(icon.backgroundColor, opacity: 0.4, radius: 18, y: 8)
            .keyframeAnimator(initialValue: 1.0, trigger: mode) { mark, scale in
                mark.scaleEffect(reduceMotion ? 1 : scale)
            } keyframes: { _ in
                SpringKeyframe(1.07, duration: 0.16)
                SpringKeyframe(1, duration: 0.4)
            }
            .padding(.bottom, Spacing.xs)
            .onAppear {
                guard blocks == 0 else { return }
                withAnimation(.smooth(duration: 0.9).delay(0.25)) { blocks = 1 }
            }
    }
}
