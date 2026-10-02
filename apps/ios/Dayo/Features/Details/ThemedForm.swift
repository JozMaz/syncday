import DayoUI
import SwiftUI

extension View {
    /// A grouped Form drawn in the theme's colours rather than the system's.
    func themedForm() -> some View {
        modifier(ThemedForm())
    }

    /// A Form section's rows on the theme's surface.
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
