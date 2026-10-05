import SyncdayCore
import SyncdayUI
import SwiftUI

/// Collapsed to a line when not chosen; the chosen one opens up to show what it brings.
struct AccountTypeCard: View {
    @Environment(\.theme) private var theme
    let type: AccountType
    let isSelected: Bool
    let select: () -> Void

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        Button(action: select) {
            VStack(alignment: .leading, spacing: Spacing.md) {
                HStack(spacing: Spacing.md) {
                    Image(systemName: type.profile.symbol)
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(Color(isSelected ? ramp.onBase : ramp.text))
                        .symbolMotion(.bounce, trigger: isSelected)
                        .frame(width: 44, height: 44)
                        .background(Color(isSelected ? ramp.base : ramp.soft), in: .circle)
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(type.copy.title).textVariant(.headline).foregroundStyle(theme.text)
                        Text(type.copy.tagline).textVariant(.caption).foregroundStyle(theme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    if isSelected {
                        Image(systemName: "checkmark.circle.fill")
                            .font(.system(size: 22, weight: .semibold))
                            .foregroundStyle(Color(ramp.base))
                            .symbolMotion(.pop)
                            .transition(.symbolEffect(.appear))
                    }
                }
                if isSelected {
                    VStack(alignment: .leading, spacing: Spacing.sm) {
                        ForEach(type.copy.features) { feature in
                            FeatureLine(feature.text, symbol: feature.symbol, tint: Color(ramp.text), pro: feature.isPro)
                        }
                    }
                    .transition(
                        .asymmetric(
                            insertion: .opacity.animation(.easeOut(duration: 0.2).delay(0.18)),
                            removal: .opacity.animation(.easeIn(duration: 0.1))
                        )
                    )
                }
            }
            .multilineTextAlignment(.leading)
            .padding(Spacing.lg)
            .background(isSelected ? Color(ramp.soft) : theme.surface, in: .rect(cornerRadius: Radius.xl))
            // Clipped to the card, so lines added as it opens never show past
            // an edge that is still growing.
            .clipShape(.rect(cornerRadius: Radius.xl))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.xl)
                    .strokeBorder(isSelected ? Color(ramp.base) : theme.separator, lineWidth: isSelected ? 2 : 1)
            }
            .glow(isSelected ? Color(ramp.base) : nil, opacity: 0.3, radius: 14, y: 6)
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: isSelected) { _, selected in selected }
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
