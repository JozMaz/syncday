import SyncdayUI
import SwiftUI

enum TileLayout {
    static let width: CGFloat = 92
    static let ring: CGFloat = 62
}

/// The tappable column every tile in the strip shares: a ring on top, short
/// lines of text under it, a squeeze and a tap of feedback when pressed.
struct TileFrame<Content: View>: View {
    var feedback: SensoryFeedback = .impact(weight: .light)
    let action: () -> Void
    @ViewBuilder var content: Content
    @State private var taps = 0

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            VStack(spacing: Spacing.xs) { content }
                .padding(.vertical, Spacing.xs)
                .frame(width: TileLayout.width)
                .contentShape(.rect(cornerRadius: Radius.md))
        }
        .buttonStyle(SqueezeStyle())
        .sensoryFeedback(feedback, trigger: taps)
    }
}

private struct SqueezeStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.94 : 1)
            .animation(.snappy(duration: 0.2), value: configuration.isPressed)
    }
}
