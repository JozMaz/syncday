import SyncdayUI
import SwiftUI

/// One dot per round: lit once done, the current one half-lit.
struct RoundDots: View {
    let rounds: Int
    let done: Int
    let ramp: Ramp

    var body: some View {
        HStack(spacing: Spacing.sm) {
            ForEach(0..<rounds, id: \.self) { index in
                Circle()
                    .fill(Color(index <= done ? ramp.base : ramp.soft))
                    .opacity(index == done ? 0.5 : 1)
                    .frame(width: 8, height: 8)
            }
        }
        .animation(.smooth, value: done)
        .accessibilityElement()
        .accessibilityLabel(Text("\(done) of \(rounds) rounds done"))
    }
}
