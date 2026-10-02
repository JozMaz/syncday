import SwiftUI

/// An SF Symbol on a soft tile in its colour, the way an activity is drawn in
/// lists, pickers and editors.
public struct SymbolTile: View {
    public enum Shape: Sendable { case rounded, circle }

    private let symbol: String
    private let ramp: Ramp
    private let size: CGFloat
    private let shape: Shape

    public init(_ symbol: String, ramp: Ramp, size: CGFloat = 30, shape: Shape = .rounded) {
        self.symbol = symbol
        self.ramp = ramp
        self.size = size
        self.shape = shape
    }

    public var body: some View {
        Image(systemName: symbol)
            .font(.system(size: size * 0.46, weight: .medium))
            .foregroundStyle(Color(ramp.text))
            .contentTransition(.symbolEffect(.replace))
            .frame(width: size, height: size)
            .background(Color(ramp.soft), in: tileShape)
            .accessibilityHidden(true)
    }

    private var tileShape: AnyShape {
        switch shape {
        case .rounded: AnyShape(.rect(cornerRadius: size * 0.29, style: .continuous))
        case .circle: AnyShape(.circle)
        }
    }
}
