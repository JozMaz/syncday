public enum Scheme: String, CaseIterable, Codable, Hashable, Sendable {
    case light, dark

    public var freeAccent: ColorKey {
        switch self {
        case .light: .blue
        case .dark: .indigo
        }
    }
}

/// The accent to draw with. A lapsed subscription keeps the stored choice, so
/// it comes back on renewal; until then the free default stands in.
public func effectiveAccent(_ settings: UserSettings, _ scheme: Scheme, _ plan: Plan) -> ColorKey {
    if !isPro(plan) { return scheme.freeAccent }
    return scheme == .dark ? settings.accentDark : settings.accentLight
}

public func isAccentLocked(_ color: ColorKey, _ scheme: Scheme, _ plan: Plan) -> Bool {
    !isPro(plan) && color != scheme.freeAccent
}

/// Themes beyond the default are Pro; a lapsed plan falls back without losing the choice.
public func effectiveThemeId(_ themeId: ThemeId, _ plan: Plan) -> ThemeId {
    isPro(plan) ? themeId : .default
}
