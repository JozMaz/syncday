import SyncdayCore
import SyncdayUI
import SwiftUI

/// The last step: what Pro adds for the chosen type, with a way past it.
struct ProStep: View {
    @Environment(\.theme) private var theme
    let type: AccountType
    let onTryPro: () -> Void
    let onDone: () -> Void

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        OnboardingFrame {
            OnboardingHero(
                symbol: "crown.fill", color: type.profile.color, title: "Made for \(type.copy.noun)",
                message: "Everything below comes with Pro. Whoever owns the group pays; everyone in it gets it."
            )
            VStack(alignment: .leading, spacing: Spacing.md) {
                ForEach(Array(type.copy.features.enumerated()), id: \.element.id) { index, feature in
                    FeatureLine(feature.text, symbol: feature.symbol, tint: Color(ramp.text), pro: feature.isPro)
                        .appear(index: index, stagger: 0.08)
                }
            }
            .padding(Spacing.lg)
            .background(theme.surface, in: .rect(cornerRadius: Radius.xl))
            .environment(\.theme, theme.accented(type.profile.color))
        } footer: {
            FilledButton("See Pro plans", action: onTryPro)
                .environment(\.theme, theme.accented(type.profile.color))
            TextLink("Maybe later", emphasis: .quiet, action: onDone)
        }
    }
}
