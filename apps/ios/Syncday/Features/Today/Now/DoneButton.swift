import SyncdayUI
import SwiftUI

struct DoneButton: View {
    let done: Bool
    let ramp: Ramp
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.xs) {
                Image(systemName: done ? "checkmark.circle.fill" : "checkmark")
                    .font(.system(size: 14, weight: .semibold))
                    .contentTransition(.symbolEffect(.replace))
                    .symbolMotion(.bounce, trigger: done)
                Text("Done").textVariant(.callout)
            }
            .foregroundStyle(Color(done ? ramp.text : ramp.onBase))
            .padding(.horizontal, 14)
            .padding(.vertical, Spacing.sm)
            .background(Color(done ? ramp.soft : ramp.base), in: .capsule)
            .overlay(Capsule().strokeBorder(Color(done ? ramp.border : ramp.base)))
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.success, trigger: done) { _, now in now }
    }
}
