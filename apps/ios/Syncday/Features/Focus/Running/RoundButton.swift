import SyncdayUI
import SwiftUI

/// A round control with a bold symbol that pops as it shows, or each time
/// `trigger` changes when one is given.
struct RoundButton: View {
    let title: LocalizedStringKey
    let symbol: String
    let size: CGFloat
    let fill: Color
    let tint: Color
    var trigger: Bool?
    let action: () -> Void
    @State private var taps = 0

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            pop(
                Image(systemName: symbol)
                    .font(.system(size: size * 0.36, weight: .bold))
                    .foregroundStyle(tint)
                    .contentTransition(.symbolEffect(.replace))
            )
            .frame(width: size, height: size)
            .background(fill, in: .circle)
        }
        .buttonStyle(.pressable)
        .accessibilityLabel(title)
        .sensoryFeedback(.impact(weight: .medium), trigger: taps)
    }

    @ViewBuilder
    private func pop(_ symbol: some View) -> some View {
        if let trigger {
            symbol.symbolMotion(.pop, trigger: trigger)
        } else {
            symbol.symbolMotion(.pop)
        }
    }
}
