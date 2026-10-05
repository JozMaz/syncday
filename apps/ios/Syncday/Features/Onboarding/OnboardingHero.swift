import SyncdayCore
import SyncdayUI
import SwiftUI

/// The big glowing symbol at the top of each onboarding step; it pops when it changes.
struct OnboardingHero: View {
    @Environment(\.theme) private var theme
    let symbol: String
    let color: ColorKey
    let title: LocalizedStringKey
    let message: LocalizedStringKey

    var body: some View {
        let ramp = theme.ramp(color)
        VStack(spacing: Spacing.sm) {
            Image(systemName: symbol)
                .font(.system(size: 42, weight: .semibold))
                .foregroundStyle(Color(ramp.onBase))
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(.pop, trigger: symbol)
                .frame(width: 96, height: 96)
                .background(Color(ramp.base), in: .circle)
                .glow(Color(ramp.base), opacity: 0.45, radius: 20, y: 10)
                .padding(.bottom, Spacing.sm)
            Text(title)
                .font(.title.bold())
                .foregroundStyle(theme.text)
            Text(message)
                .textVariant(.body)
                .foregroundStyle(theme.textSecondary)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .animation(.smooth, value: color)
    }
}
