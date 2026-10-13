import SyncdayUI
import SwiftUI

/// A capsule the person picks from a row of options.
struct ChoiceChip<Label: View>: View {
    enum Look {
        /// Solid accent when picked, for a single choice such as a duration.
        case filled
        /// Soft accent when picked, for several at once such as reminders.
        case soft
        /// Outlined, for a choice that carries its own picture such as a person.
        case outlined
    }

    @Environment(\.theme) private var theme
    @State private var taps = 0
    let selected: Bool
    var look: Look = .soft
    let action: () -> Void
    @ViewBuilder let label: Label

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            HStack(spacing: Spacing.xs) { label }
                .textVariant(look == .soft ? .caption : .callout)
                .foregroundStyle(foreground)
                .padding(.horizontal, horizontalPadding)
                .padding(.vertical, look == .soft ? 6 : 7)
                .background(background, in: .capsule)
                .overlay(Capsule().strokeBorder(border))
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: taps)
        .animation(.snappy, value: selected)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private var horizontalPadding: CGFloat {
        switch look {
        case .filled: 14
        case .soft, .outlined: Spacing.md
        }
    }

    private var foreground: Color {
        switch look {
        case .filled: selected ? theme.onAccent : theme.text
        case .soft: selected ? theme.accentText : theme.textSecondary
        case .outlined: theme.text
        }
    }

    private var background: Color {
        switch look {
        case .filled: selected ? theme.accent : theme.surfaceSunken
        case .soft: selected ? theme.accentSoft : theme.surfaceSunken
        case .outlined: selected ? theme.accentSoft : theme.surface
        }
    }

    private var border: Color {
        look == .outlined ? (selected ? theme.accent : theme.separator) : .clear
    }
}

extension ChoiceChip where Label == Text {
    /// A label already worked out in code, such as "45m".
    init(verbatim title: String, selected: Bool, look: Look = .soft, action: @escaping () -> Void) {
        self.init(selected: selected, look: look, action: action) { Text(verbatim: title) }
    }

    init(_ title: LocalizedStringKey, selected: Bool, look: Look = .soft, action: @escaping () -> Void) {
        self.init(selected: selected, look: look, action: action) { Text(title) }
    }
}
