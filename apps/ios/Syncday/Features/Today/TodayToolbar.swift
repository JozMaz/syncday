import SyncdayUI
import SwiftUI

/// Back to today once you have wandered off, day templates, and a new event on
/// the day being viewed. Days are stepped by swiping or in the week, which
/// leaves the bar room for the day's name once it shrinks into it.
struct TodayToolbar: ToolbarContent {
    @Environment(\.theme) private var theme
    let isToday: Bool
    let jumpToToday: () -> Void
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
        ToolbarItem(placement: .topBarTrailing) {
            Button("New event", systemImage: "plus", action: newEvent)
                .buttonStyle(.glassProminent)
                .tint(theme.accent)
        }
    }
}
