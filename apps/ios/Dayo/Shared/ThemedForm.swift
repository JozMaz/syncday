import DayoUI
import SwiftUI

extension View {
    /// A grouped Form or List on the theme's page colour instead of the system's.
    func themedForm() -> some View {
        modifier(ThemedForm())
    }

    /// The rows of a Form section on the theme's surface, so themes such as
    /// Paper read the same inside a Form as on a card.
    func themedRows() -> some View {
        modifier(ThemedRows())
    }
}

private struct ThemedForm: ViewModifier {
    @Environment(\.theme) private var theme

    func body(content: Content) -> some View {
        content.scrollContentBackground(.hidden).background(theme.bg)
    }
}

private struct ThemedRows: ViewModifier {
    @Environment(\.theme) private var theme

    func body(content: Content) -> some View {
        content.listRowBackground(theme.surface).listRowSeparatorTint(theme.separator)
    }
}
