import Foundation

/// An 8-bit sRGB colour. Kept apart from SwiftUI so the palette maths and its
/// contrast guarantees can be tested on plain numbers.
public struct RGB: Hashable, Sendable {
    public let red: UInt8
    public let green: UInt8
    public let blue: UInt8

    public init(red: UInt8, green: UInt8, blue: UInt8) {
        self.red = red
        self.green = green
        self.blue = blue
    }

    public init(hex: UInt32) {
        self.init(red: UInt8((hex >> 16) & 0xFF), green: UInt8((hex >> 8) & 0xFF), blue: UInt8(hex & 0xFF))
    }

    public static let white = RGB(hex: 0xFFFFFF)
    public static let ink = RGB(hex: 0x12131A)

    public var hex: String {
        String(format: "#%02X%02X%02X", red, green, blue)
    }

    /// WCAG relative luminance.
    public var luminance: Double {
        func linear(_ channel: UInt8) -> Double {
            let value = Double(channel) / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
    }

    public func contrast(with other: RGB) -> Double {
        let (a, b) = (luminance, other.luminance)
        return (max(a, b) + 0.05) / (min(a, b) + 0.05)
    }

    /// OKLCH to sRGB, clamping out-of-gamut channels.
    public init(l: Double, c: Double, h: Double) {
        let radians = h * .pi / 180
        let a = c * cos(radians)
        let b = c * sin(radians)
        let lCone = pow(l + 0.3963377774 * a + 0.2158037573 * b, 3)
        let mCone = pow(l - 0.1055613458 * a - 0.0638541728 * b, 3)
        let sCone = pow(l - 0.0894841775 * a - 1.291485548 * b, 3)
        func encode(_ linear: Double) -> UInt8 {
            let value = min(1, max(0, linear))
            let gamma = value <= 0.0031308 ? 12.92 * value : 1.055 * pow(value, 1 / 2.4) - 0.055
            return UInt8((min(1, max(0, gamma)) * 255).rounded(.toNearestOrAwayFromZero))
        }
        self.init(
            red: encode(4.0767416621 * lCone - 3.3077115913 * mCone + 0.2309699292 * sCone),
            green: encode(-1.2684380046 * lCone + 2.6097574011 * mCone - 0.3413193965 * sCone),
            blue: encode(-0.0041960863 * lCone - 0.7034186147 * mCone + 1.707614701 * sCone)
        )
    }
}
