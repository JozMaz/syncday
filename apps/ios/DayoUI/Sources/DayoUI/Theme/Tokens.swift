import SwiftUI

public enum Spacing {
    public static let xs: CGFloat = 4
    public static let sm: CGFloat = 8
    public static let md: CGFloat = 12
    public static let lg: CGFloat = 16
    public static let xl: CGFloat = 24
    public static let xxl: CGFloat = 32
    /// Horizontal inset for screen-level content, matching iOS grouped lists.
    public static let gutter: CGFloat = 20
}

public enum Radius {
    public static let sm: CGFloat = 8
    public static let md: CGFloat = 12
    public static let lg: CGFloat = 18
    public static let xl: CGFloat = 26
}

/// The app's type ramp, on Dynamic Type text styles so it scales with the
/// person's text size setting.
public enum TextVariant: Sendable {
    case display, title, headline, body, callout, caption, mono

    public var font: Font {
        switch self {
        case .display: .largeTitle.bold()
        case .title: .title2.weight(.semibold)
        case .headline: .headline
        case .body: .body
        case .callout: .callout.weight(.medium)
        case .caption: .footnote.weight(.medium)
        case .mono: .footnote.weight(.semibold).monospacedDigit()
        }
    }
}

extension View {
    public func textVariant(_ variant: TextVariant) -> some View {
        font(variant.font)
    }

    /// A soft coloured shadow under a card or badge.
    public func glow(_ color: Color?, opacity: Double = 0.35, radius: CGFloat = 10, y: CGFloat = 4) -> some View {
        shadow(color: (color ?? .clear).opacity(color == nil ? 0 : opacity), radius: radius, y: y)
    }
}
