import SyncdayCore
import SyncdayUI
import SwiftUI

/// One accent for both light and dark. On the free plan only the default is
/// open and the rest lead to the paywall.
struct AccentPicker: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    @Binding var settings: UserSettings

    private var accent: Binding<ColorKey> {
        Binding {
            effectiveAccent(settings, theme.scheme, entitlements.plan)
        } set: { color in
            settings.accentLight = color
            settings.accentDark = color
        }
    }

    var body: some View {
        ColorSwatches(
            accent, options: ColorKey.accents, scheme: theme.scheme,
            isLocked: { isAccentLocked($0, theme.scheme, entitlements.plan) },
            onLocked: { _ in router.present(.paywall(.customAccent)) }
        )
    }
}
