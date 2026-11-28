import SyncdayCore
import SyncdayUI
import SwiftUI

/// A soft wash of the icon's colour behind the top of the screen, fading out
/// before the form, so the mark does not float on a blank page.
struct AuthGlow: View {
    @Environment(\.theme) private var theme
    let color: Color

    var body: some View {
        RadialGradient(
            colors: [color.opacity(theme.scheme == .dark ? 0.28 : 0.18), color.opacity(0)],
            center: .top, startRadius: 0, endRadius: 420
        )
        .frame(height: 440)
        .ignoresSafeArea()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
