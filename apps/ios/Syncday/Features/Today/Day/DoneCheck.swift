import SyncdayUI
import SwiftUI

/// The tick at the end of a card. Marks are private, so anyone who can see the
/// event can tick it off for themselves.
struct DoneCheck: View {
    @Environment(\.theme) private var theme
    let done: Bool
    let ramp: Ramp
    let toggle: () -> Void

    var body: some View {
        Button(action: toggle) {
            Image(systemName: done ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 26, weight: .medium))
                .foregroundStyle(done ? Color(ramp.onBase) : Color(ramp.base), done ? Color(ramp.base) : theme.surface.opacity(0.75))
                .symbolRenderingMode(.palette)
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(.pop, trigger: done)
                .frame(minWidth: 44, minHeight: 44)
        }
        .buttonStyle(.plain)
        .sensoryFeedback(trigger: done) { _, now in now ? .success : .selection }
        .accessibilityLabel(done ? "Done" : "Mark done")
    }
}
