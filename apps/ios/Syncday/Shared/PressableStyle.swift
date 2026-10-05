import SwiftUI

/// A tappable surface that gives slightly under the finger, for cards and
/// chips that are not drawn as buttons.
struct PressableStyle: ButtonStyle {
    var pressedScale: CGFloat = 0.97
    /// Played as the finger lands, like a key giving way.
    var feedback: SensoryFeedback?

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? pressedScale : 1)
            .animation(.spring(duration: 0.25, bounce: 0.3), value: configuration.isPressed)
            .sensoryFeedback(trigger: configuration.isPressed) { _, pressed in pressed ? feedback : nil }
    }
}

extension ButtonStyle where Self == PressableStyle {
    static var pressable: PressableStyle { PressableStyle() }

    static func pressable(feedback: SensoryFeedback) -> PressableStyle {
        PressableStyle(feedback: feedback)
    }
}
