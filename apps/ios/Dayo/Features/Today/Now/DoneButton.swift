import DayoUI
import SwiftUI

struct DoneButton: View {
    let done: Bool
    let ramp: Ramp
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Label("Done", systemImage: done ? "checkmark.circle.fill" : "checkmark")
                .labelStyle(.compact)
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(.bounce, trigger: done)
                .textVariant(.callout)
                .foregroundStyle(Color(done ? ramp.text : ramp.onBase))
                .padding(.horizontal, 14)
                .padding(.vertical, Spacing.sm)
                .background(Color(done ? ramp.soft : ramp.base), in: .capsule)
                .overlay(Capsule().strokeBorder(Color(done ? ramp.border : ramp.base)))
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.success, trigger: done) { _, now in now }
    }
}
