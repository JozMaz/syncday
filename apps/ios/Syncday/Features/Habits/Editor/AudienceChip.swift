import SyncdayUI
import SwiftUI

/// One choice of who a goal is for, outlined in the accent when chosen.
struct AudienceChip<Label: View>: View {
    @Environment(\.theme) private var theme
    let selected: Bool
    let action: () -> Void
    @ViewBuilder var label: Label

    var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.xs) { label }
                .textVariant(.callout)
                .foregroundStyle(theme.text)
                .padding(.horizontal, Spacing.md)
                .padding(.vertical, 7)
                .background(selected ? theme.accentSoft : theme.surface, in: .capsule)
                .overlay(Capsule().strokeBorder(selected ? theme.accent : theme.separator))
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: selected) { _, now in now }
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
