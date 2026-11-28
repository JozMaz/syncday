import SyncdayUI
import SwiftUI

extension View {
    /// Before there is an account there are no chosen colours, so these screens
    /// take the colour of the Home Screen icon: the buttons and links match the
    /// icon the person just tapped.
    func iconTinted(_ icon: AppIconChoice = .current) -> some View {
        modifier(IconTinted(icon: icon))
    }
}

private struct IconTinted: ViewModifier {
    @Environment(\.theme) private var theme
    let icon: AppIconChoice

    func body(content: Content) -> some View {
        let tinted = icon.background.accent.map(theme.accented) ?? theme
        content
            .environment(\.theme, tinted)
            .tint(tinted.accent)
    }
}
