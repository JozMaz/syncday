import SwiftUI

extension View {
    /// The app's raised card: Liquid Glass in a rounded rectangle.
    public func glassCard(padded: Bool = true, radius: CGFloat = Radius.xl, tint: Color? = nil) -> some View {
        padding(padded ? Spacing.lg : 0)
            .frame(maxWidth: .infinity, alignment: .leading)
            .glassEffect(.regular.tint(tint), in: .rect(cornerRadius: radius))
    }
}
