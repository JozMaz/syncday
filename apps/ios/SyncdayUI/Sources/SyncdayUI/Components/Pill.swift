import SwiftUI

/// A small capsule action in a colour ramp: soft when idle, filled when active.
public struct Pill: View {
    /// Small for quick actions on a card, regular for a row of choices in a form.
    public enum Size: Sendable { case small, regular }

    private let title: LocalizedStringKey
    private let symbol: String?
    private let ramp: Ramp
    private let active: Bool
    private let size: Size
    private let feedback: SensoryFeedback
    private let action: () -> Void

    public init(
        _ title: LocalizedStringKey, symbol: String? = nil, ramp: Ramp, active: Bool = false, size: Size = .small,
        feedback: SensoryFeedback = .impact(weight: .light), action: @escaping () -> Void
    ) {
        self.title = title
        self.symbol = symbol
        self.ramp = ramp
        self.active = active
        self.size = size
        self.feedback = feedback
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.xs) {
                if let symbol {
                    Image(systemName: symbol)
                        .font(.system(size: size == .small ? 13 : 14, weight: .semibold))
                        .symbolMotion(.bounce, trigger: active)
                }
                Text(title).textVariant(size == .small ? .caption : .callout)
            }
            .foregroundStyle(Color(active ? ramp.onBase : ramp.text))
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, size == .small ? 7 : 8)
            .background(Color(active ? ramp.base : ramp.soft), in: .capsule)
            .overlay(Capsule().strokeBorder(Color(active ? ramp.base : ramp.border)))
        }
        .buttonStyle(PillPress(feedback: feedback))
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}

/// Gives under the finger with a tap of feedback, the way the old chips did.
private struct PillPress: ButtonStyle {
    let feedback: SensoryFeedback

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.spring(duration: 0.25, bounce: 0.3), value: configuration.isPressed)
            .sensoryFeedback(trigger: configuration.isPressed) { _, pressed in pressed ? feedback : nil }
    }
}
