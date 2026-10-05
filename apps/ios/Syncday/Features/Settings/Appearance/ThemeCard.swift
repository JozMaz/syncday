import SyncdayCore
import SyncdayUI
import SwiftUI

/// A thumbnail of the theme in the current scheme: page, a card, an accent bar.
struct ThemeCard: View {
    @Environment(\.theme) private var theme
    let definition: ThemeDefinition
    let isSelected: Bool
    let isLocked: Bool
    let select: () -> Void

    var body: some View {
        let neutrals = definition.neutrals(theme.scheme)
        let accentKey = theme.scheme == .light ? definition.accent.light : definition.accent.dark
        Button(action: select) {
            VStack(spacing: Spacing.xs) {
                VStack(alignment: .leading, spacing: 6) {
                    Capsule().fill(Color(neutrals.text).opacity(0.8)).frame(width: 36, height: 8)
                    VStack(alignment: .leading, spacing: 4) {
                        Capsule().fill(Color(accentKey.ramp(theme.scheme).base)).frame(height: 6)
                        bar(neutrals, width: 0.7)
                        bar(neutrals, width: 0.5)
                        Spacer(minLength: 0)
                    }
                    .padding(6)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
                    .background(Color(neutrals.surface), in: .rect(cornerRadius: Radius.sm))
                }
                .padding(Spacing.sm)
                .frame(width: 78, height: 104)
                .background(Color(neutrals.bg), in: .rect(cornerRadius: Radius.md))
                .overlay(alignment: .topTrailing) {
                    if isLocked {
                        Image(systemName: "lock.fill")
                            .font(.system(size: 11, weight: .semibold))
                            .foregroundStyle(Color(neutrals.textSecondary))
                            .padding(6)
                    }
                }
                .overlay {
                    RoundedRectangle(cornerRadius: Radius.md)
                        .strokeBorder(isSelected ? theme.accent : theme.separator, lineWidth: isSelected ? 2.5 : 1)
                }
                Text(definition.name)
                    .textVariant(.caption)
                    .foregroundStyle(isSelected ? theme.accent : theme.textSecondary)
            }
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: isSelected) { _, selected in selected }
        .accessibilityLabel(definition.name)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }

    private func bar(_ neutrals: Neutrals, width fraction: CGFloat) -> some View {
        Capsule()
            .fill(Color(neutrals.textTertiary))
            .frame(width: 50 * fraction, height: 5)
    }
}
