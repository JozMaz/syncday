import SyncdayCore
import SyncdayUI
import SwiftUI

/// Picking a theme also brings its accents, which stay adjustable afterwards.
struct ThemePicker: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Router.self) private var router
    @Binding var settings: UserSettings

    var body: some View {
        let current = effectiveThemeId(settings.themeId, entitlements.plan)
        ScrollView(.horizontal) {
            HStack(spacing: Spacing.md) {
                ForEach(ThemeDefinition.all) { definition in
                    let locked = definition.id != .default && !entitlements.can(.themes)
                    ThemeCard(definition: definition, isSelected: definition.id == current, isLocked: locked) {
                        if locked { router.present(.paywall(.themes)) } else { apply(definition) }
                    }
                }
            }
            .padding(.vertical, Spacing.xs)
        }
        .scrollIndicators(.hidden)
        .scrollClipDisabled()
    }

    private func apply(_ definition: ThemeDefinition) {
        settings.themeId = definition.id
        settings.accentLight = definition.accent.light
        settings.accentDark = definition.accent.dark
    }
}
