import SyncdayUI
import SwiftUI

/// A round tick box that fills with a pop and a success buzz, so checking
/// something off feels like it landed. Read-only without `toggle`.
struct CheckCircle: View {
    @Environment(\.theme) private var theme
    let done: Bool
    var tint: Color?
    var toggle: (() -> Void)?

    var body: some View {
        if let toggle {
            Button(action: toggle) { symbol }
                .buttonStyle(.plain)
                .sensoryFeedback(trigger: done) { _, now in now ? .success : .selection }
                .accessibilityLabel(done ? "Done" : "Mark done")
        } else {
            symbol
        }
    }

    private var symbol: some View {
        Image(systemName: done ? "checkmark.circle.fill" : "circle")
            .font(.system(size: 22))
            .foregroundStyle(done ? tint ?? theme.accent : theme.textTertiary)
            .contentTransition(.symbolEffect(.replace))
            .symbolEffect(.bounce, value: done)
            .frame(minWidth: 30, minHeight: 30)
    }
}
