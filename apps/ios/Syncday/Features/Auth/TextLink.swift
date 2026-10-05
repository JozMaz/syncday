import SyncdayUI
import SwiftUI

/// A secondary action written as a line of text: switching forms, skipping a step.
struct TextLink: View {
    enum Emphasis { case accent, quiet }

    @Environment(\.theme) private var theme
    @State private var taps = 0
    private let title: LocalizedStringKey
    private let emphasis: Emphasis
    private let action: () -> Void

    init(_ title: LocalizedStringKey, emphasis: Emphasis = .accent, action: @escaping () -> Void) {
        self.title = title
        self.emphasis = emphasis
        self.action = action
    }

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            Text(title)
                .textVariant(.callout)
                .foregroundStyle(emphasis == .accent ? theme.accent : theme.textSecondary)
                .multilineTextAlignment(.center)
                .frame(maxWidth: .infinity, minHeight: 36)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.selection, trigger: taps)
    }
}
