import SyncdayCore
import SyncdayUI
import SwiftUI

/// Light and dark each keep their own accent; on the free plan only the
/// scheme's default is open and the rest lead to the paywall.
struct AccentSection: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Router.self) private var router
    let scheme: Scheme
    @Binding var settings: UserSettings

    private var accent: Binding<ColorKey> {
        Binding {
            effectiveAccent(settings, scheme, entitlements.plan)
        } set: { color in
            switch scheme {
            case .light: settings.accentLight = color
            case .dark: settings.accentDark = color
            }
        }
    }

    var body: some View {
        Section {
            ColorSwatches(
                accent, options: ColorKey.accents, scheme: scheme,
                isLocked: { isAccentLocked($0, scheme, entitlements.plan) },
                onLocked: { _ in router.present(.paywall(.customAccent)) }
            )
            .padding(.vertical, Spacing.xs)
        } header: {
            Text(scheme == .light ? "Light accent" : "Dark accent")
        } footer: {
            if scheme == .light {
                Text(entitlements.isPro ? "Light and dark each keep their own accent." : "Pick any accent colour with Pro.")
            }
        }
        .themedRows()
    }
}
