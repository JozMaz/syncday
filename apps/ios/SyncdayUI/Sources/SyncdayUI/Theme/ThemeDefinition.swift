import SyncdayCore

/// The colours that are not an activity's or the accent: backgrounds, surfaces,
/// separators and text, per scheme.
public struct Neutrals: Hashable, Sendable {
    public let bg: RGB
    public let bgElevated: RGB
    public let surface: RGB
    public let surfaceSunken: RGB
    public let separator: RGB
    public let text: RGB
    public let textSecondary: RGB
    public let textTertiary: RGB
    /// Behind sheets and dimmed content.
    public let scrimOpacity: Double
}

public struct ThemeDefinition: Identifiable, Sendable {
    public let id: ThemeId
    public let name: String
    /// Applied when the theme is picked; the accent can still be changed after.
    public let accent: (light: ColorKey, dark: ColorKey)
    let light: Neutrals
    let dark: Neutrals

    public func neutrals(_ scheme: Scheme) -> Neutrals {
        scheme == .light ? light : dark
    }

    public static func of(_ id: ThemeId) -> ThemeDefinition {
        all.first { $0.id == id } ?? all[0]
    }

    public static let all: [ThemeDefinition] = [classic, midnight, paper, forest, rose]
}

private func makeNeutrals(
    _ bg: UInt32, _ bgElevated: UInt32, _ surface: UInt32, _ surfaceSunken: UInt32, _ separator: UInt32,
    _ text: UInt32, _ textSecondary: UInt32, _ textTertiary: UInt32, scrim: Double
) -> Neutrals {
    Neutrals(
        bg: RGB(hex: bg), bgElevated: RGB(hex: bgElevated), surface: RGB(hex: surface),
        surfaceSunken: RGB(hex: surfaceSunken), separator: RGB(hex: separator), text: RGB(hex: text),
        textSecondary: RGB(hex: textSecondary), textTertiary: RGB(hex: textTertiary), scrimOpacity: scrim
    )
}

extension ThemeDefinition {
    static let classic = ThemeDefinition(
        id: .default, name: String(localized: "Classic", comment: "A colour theme's name"), accent: (.blue, .indigo),
        light: makeNeutrals(0xF2F2F7, 0xFFFFFF, 0xFFFFFF, 0xE9E9EF, 0xD8D8DE, 0x12131A, 0x61616B, 0x9A9AA4, scrim: 0.28),
        dark: makeNeutrals(0x000000, 0x1C1C1F, 0x141416, 0x0B0B0D, 0x2C2C31, 0xF5F5F7, 0x9E9EA8, 0x6A6A74, scrim: 0.5)
    )

    static let midnight = ThemeDefinition(
        id: .midnight, name: String(localized: "Midnight", comment: "A colour theme's name"), accent: (.indigo, .blue),
        light: makeNeutrals(0xEEF1F8, 0xFFFFFF, 0xFFFFFF, 0xE2E7F2, 0xCDD4E4, 0x0E1426, 0x556079, 0x8F98AE, scrim: 0.28),
        dark: makeNeutrals(0x070B16, 0x141B2D, 0x0F1524, 0x05080F, 0x232C43, 0xEEF2FF, 0x99A3BD, 0x66708A, scrim: 0.55)
    )

    static let paper = ThemeDefinition(
        id: .paper, name: String(localized: "Paper", comment: "A colour theme's name"), accent: (.orange, .orange),
        light: makeNeutrals(0xF6F1E7, 0xFFFCF5, 0xFFFCF5, 0xECE5D6, 0xDDD3C0, 0x221C12, 0x6E6452, 0xA39884, scrim: 0.28),
        dark: makeNeutrals(0x15120D, 0x221E17, 0x1B1812, 0x0F0D09, 0x332D23, 0xF4EEE2, 0xAFA591, 0x7A715F, scrim: 0.5)
    )

    static let forest = ThemeDefinition(
        id: .forest, name: String(localized: "Forest", comment: "A colour theme's name"), accent: (.green, .green),
        light: makeNeutrals(0xEEF3EE, 0xFFFFFF, 0xFFFFFF, 0xE1EAE2, 0xCBD8CD, 0x0F1A12, 0x55665A, 0x8E9E92, scrim: 0.28),
        dark: makeNeutrals(0x08100B, 0x142019, 0x0F1813, 0x050A07, 0x223128, 0xEAF4EC, 0x98AB9D, 0x66786B, scrim: 0.5)
    )

    static let rose = ThemeDefinition(
        id: .rose, name: String(localized: "Rose", comment: "A colour theme's name"), accent: (.pink, .pink),
        light: makeNeutrals(0xF8EFF2, 0xFFFFFF, 0xFFFFFF, 0xEFE1E6, 0xE0CCD4, 0x22121A, 0x735A66, 0xA8919C, scrim: 0.28),
        dark: makeNeutrals(0x12080C, 0x22131A, 0x1A0E14, 0x0C0508, 0x35202A, 0xF8EAF0, 0xB59AA6, 0x806571, scrim: 0.5)
    )
}
