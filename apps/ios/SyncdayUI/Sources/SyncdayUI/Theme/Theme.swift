import SyncdayCore
import SwiftUI

/// Everything a view needs to colour itself, resolved for one scheme. Read it
/// with `@Environment(\.theme)`.
public struct Theme: Sendable {
    public let scheme: Scheme
    public let themeId: ThemeId
    public let accentKey: ColorKey
    public let neutrals: Neutrals
    public let accentRamp: Ramp

    public init(scheme: Scheme, accent: ColorKey, themeId: ThemeId = .default) {
        self.scheme = scheme
        self.themeId = themeId
        self.accentKey = accent
        self.neutrals = ThemeDefinition.of(themeId).neutrals(scheme)
        self.accentRamp = accent.ramp(scheme)
    }

    /// What the person sees given their settings and plan: a lapsed Pro keeps
    /// its choices stored but draws with the free look until it renews.
    public init(settings: UserSettings, plan: Plan, scheme: Scheme) {
        self.init(
            scheme: scheme, accent: effectiveAccent(settings, scheme, plan), themeId: effectiveThemeId(settings.themeId, plan)
        )
    }

    public func ramp(_ key: ColorKey) -> Ramp {
        key.ramp(scheme)
    }

    public var bg: Color { Color(neutrals.bg) }
    public var bgElevated: Color { Color(neutrals.bgElevated) }
    public var surface: Color { Color(neutrals.surface) }
    public var surfaceSunken: Color { Color(neutrals.surfaceSunken) }
    public var separator: Color { Color(neutrals.separator) }
    public var text: Color { Color(neutrals.text) }
    public var textSecondary: Color { Color(neutrals.textSecondary) }
    public var textTertiary: Color { Color(neutrals.textTertiary) }
    public var scrim: Color { .black.opacity(neutrals.scrimOpacity) }

    public var accent: Color { Color(accentRamp.base) }
    public var accentSoft: Color { Color(accentRamp.soft) }
    public var accentBorder: Color { Color(accentRamp.border) }
    public var accentText: Color { Color(accentRamp.text) }
    public var onAccent: Color { Color(accentRamp.onBase) }
    public var danger: Color { Color(ColorKey.red.ramp(scheme).base) }
}

extension Color {
    public init(_ rgb: RGB) {
        self.init(.sRGB, red: Double(rgb.red) / 255, green: Double(rgb.green) / 255, blue: Double(rgb.blue) / 255)
    }
}

extension EnvironmentValues {
    @Entry public var theme = Theme(scheme: .light, accent: .blue)
}
