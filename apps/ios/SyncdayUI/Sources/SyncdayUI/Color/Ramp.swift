import SyncdayCore

/// The five shades every colour comes in: a fill, the label on that fill, a
/// soft tint for backgrounds, a border, and a readable text colour.
public struct Ramp: Hashable, Sendable {
    public let base: RGB
    public let onBase: RGB
    public let soft: RGB
    public let border: RGB
    public let text: RGB
}

extension ColorKey {
    /// Hue angles spread around the OKLCH wheel; chroma tuned per family.
    var hue: (h: Double, c: Double) {
        switch self {
        case .red: (25, 0.17)
        case .coral: (38, 0.16)
        case .orange: (55, 0.16)
        case .amber: (80, 0.15)
        case .lime: (115, 0.15)
        case .green: (145, 0.15)
        case .mint: (168, 0.13)
        case .teal: (190, 0.12)
        case .cyan: (215, 0.13)
        case .sky: (236, 0.14)
        case .blue: (256, 0.16)
        case .indigo: (283, 0.16)
        case .violet: (297, 0.16)
        case .purple: (315, 0.15)
        case .magenta: (330, 0.16)
        case .pink: (350, 0.15)
        case .rose: (8, 0.14)
        case .brown: (58, 0.06)
        case .sand: (88, 0.05)
        case .slate: (240, 0.04)
        case .graphite: (260, 0.015)
        }
    }

    public func ramp(_ scheme: Scheme) -> Ramp {
        Ramp.cache[scheme == .light ? 0 : 1][self]!
    }
}

extension Ramp {
    /// Enough for bold labels on a filled control (WCAG's large-text level). The
    /// stricter pick of whichever reads best puts black on mid blues and greens,
    /// where iOS itself keeps white; dark text is kept for the pale fills that
    /// genuinely need it, such as amber and lime.
    static let whiteOnFillMinimum = 3.0

    init(_ key: ColorKey, _ scheme: Scheme) {
        let (h, c) = key.hue
        switch scheme {
        case .light:
            base = RGB(l: 0.63, c: c, h: h)
            soft = RGB(l: 0.915, c: c * 0.42, h: h)
            border = RGB(l: 0.82, c: c * 0.5, h: h)
            text = RGB(l: 0.45, c: c * 0.95, h: h)
        case .dark:
            base = RGB(l: 0.66, c: c * 0.92, h: h)
            soft = RGB(l: 0.32, c: c * 0.5, h: h)
            border = RGB(l: 0.42, c: c * 0.55, h: h)
            text = RGB(l: 0.82, c: c * 0.8, h: h)
        }
        onBase = base.contrast(with: .white) >= Self.whiteOnFillMinimum ? .white : .ink
    }

    /// Computed once; the palette is fixed.
    fileprivate static let cache: [[ColorKey: Ramp]] = [Scheme.light, .dark].map { scheme in
        Dictionary(uniqueKeysWithValues: ColorKey.allCases.map { ($0, Ramp($0, scheme)) })
    }
}
