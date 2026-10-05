import SyncdayUI
import SwiftUI

extension View {
    /// A grouped Form or List on the theme's page colour instead of the system's.
    func themedForm() -> some View {
        modifier(ThemedForm())
    }

    /// The rows of a Form section on the theme's surface, so themes such as
    /// Paper read the same inside a Form as on a card. Separators stay the
    /// system's translucent hairline, which sits lightly on any surface.
    func themedRows() -> some View {
        modifier(ThemedRows())
    }

    /// A row that draws its own card, so the Form adds no background or inset.
    func bareRow() -> some View {
        listRowInsets(EdgeInsets()).listRowBackground(Color.clear).listRowSeparator(.hidden)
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
        content.listRowBackground(theme.surface)
    }
}
