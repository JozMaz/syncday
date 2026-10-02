import SwiftUI

/// A small capsule action in a colour ramp: soft when idle, filled when active.
public struct Pill: View {
    private let title: LocalizedStringKey
    private let symbol: String?
    private let ramp: Ramp
    private let active: Bool
    private let action: () -> Void

    public init(_ title: LocalizedStringKey, symbol: String? = nil, ramp: Ramp, active: Bool = false, action: @escaping () -> Void) {
        self.title = title
        self.symbol = symbol
        self.ramp = ramp
        self.active = active
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.xs) {
                if let symbol {
                    Image(systemName: symbol).font(.system(size: 13)).symbolEffect(.bounce, value: active)
                }
                Text(title).textVariant(.caption)
            }
            .foregroundStyle(Color(active ? ramp.onBase : ramp.text))
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, 7)
            .background(Color(active ? ramp.base : ramp.soft), in: .capsule)
            .overlay(Capsule().strokeBorder(Color(active ? ramp.base : ramp.border)))
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.impact(weight: .light), trigger: active)
    }
}
