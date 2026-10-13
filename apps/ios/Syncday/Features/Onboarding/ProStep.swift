import SyncdayCore
import SyncdayUI
import SwiftUI

/// The last step: what Pro adds for the chosen type, with a way past it.
struct ProStep: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    @State private var trial: TrialLength?
    let type: AccountType
    let onTryPro: () -> Void
    let onDone: () -> Void

    private var message: LocalizedStringKey {
        type.profile.createsGroup
            ? "Features marked Pro come with a subscription. Only the group owner subscribes, and everyone in the group gets them."
            : "Features marked Pro come with a subscription."
    }

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        OnboardingFrame {
            OnboardingHero(
                symbol: "crown.fill", color: type.profile.color, title: type.copy.proTitle, message: message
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
            FilledButton(trial.map { "Try Pro free for \($0.span)" } ?? "See Pro plans", action: onTryPro)
                .environment(\.theme, theme.accented(type.profile.color))
                .contentTransition(.opacity)
                .animation(.smooth, value: trial)
            if let trial {
                Text("Nothing to pay for \(trial.span). Cancel any time in Settings.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
            }
            TextLink("Maybe later", emphasis: .quiet, action: onDone)
        }
        .task { trial = await entitlements.availableTrial() }
    }
}
