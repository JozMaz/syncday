import SyncdayCore
import SwiftUI

/// One event on one day, on its own sheet. Editing it, or opening something it
/// clashes with, pushes onto the sheet's own stack.
struct EventDetailScreen: View {
    @Environment(\.dismiss) private var dismiss
    @State private var path: [EventRoute] = []
    let ruleId: Id
    let date: LocalDate

    var body: some View {
        NavigationStack(path: $path) {
            EventDetailView(ruleId: ruleId, date: date, open: open)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Close", systemImage: "xmark", role: .close) { dismiss() }
                    }
                }
                .navigationDestination(for: EventRoute.self) { route in
                    switch route {
                    case .detail(let ruleId, let date):
                        EventDetailView(ruleId: ruleId, date: date, open: open)
                    case .edit(let ruleId, let date):
                        EventEditorForm(mode: .edit(ruleId: ruleId, date: date)) { dismiss() }
                    }
                }
        }
    }

    private func open(_ route: EventRoute) {
        path.append(route)
    }
}
