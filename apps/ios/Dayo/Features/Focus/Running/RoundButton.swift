import SwiftUI

/// A round control with a bold symbol that pops when tapped.
struct RoundButton: View {
    let title: LocalizedStringKey
    let symbol: String
    let size: CGFloat
    let fill: Color
    let tint: Color
    let action: () -> Void
    @State private var taps = 0

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            Image(systemName: symbol)
                .font(.system(size: size * 0.36, weight: .bold))
                .foregroundStyle(tint)
                .contentTransition(.symbolEffect(.replace))
                .symbolEffect(.bounce, value: taps)
                .frame(width: size, height: size)
                .background(fill, in: .circle)
        }
        .buttonStyle(.pressable)
        .accessibilityLabel(title)
        .sensoryFeedback(.impact(weight: .medium), trigger: taps)
    }
}

