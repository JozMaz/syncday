import SyncdayUI
import SwiftUI

/// Back to today once you have wandered off, day templates, stepping a day at
/// a time, and a new event on the day being viewed.
struct TodayToolbar: ToolbarContent {
    @Environment(\.theme) private var theme
    let isToday: Bool
    let jumpToToday: () -> Void
    let shift: (Int) -> Void
    let newEvent: () -> Void
    let saveTemplate: () -> Void
    let useTemplate: () -> Void

    var body: some ToolbarContent {
        if !isToday {
            ToolbarItem(placement: .topBarLeading) {
                Button("Today", systemImage: "arrow.uturn.left", action: jumpToToday)
                    .labelStyle(.titleAndIcon)
                    .tint(theme.accent)
            }
        }
        ToolbarItem(placement: .topBarLeading) {
            Menu("Templates", systemImage: "square.on.square") {
                Button("Use a template", systemImage: "square.and.arrow.down.on.square", action: useTemplate)
                Button("Save day as template", systemImage: "plus.square.on.square", action: saveTemplate)
            }
            .accessibilityIdentifier("templates-menu")
        }
        ToolbarItemGroup(placement: .topBarTrailing) {
            Button("Previous day", systemImage: "chevron.left") { shift(-1) }
            Button("Next day", systemImage: "chevron.right") { shift(1) }
        }
        ToolbarSpacer(.fixed, placement: .topBarTrailing)
        ToolbarItem(placement: .topBarTrailing) {
            Button("New event", systemImage: "plus", action: newEvent)
                .buttonStyle(.glassProminent)
                .tint(theme.accent)
        }
    }
}
