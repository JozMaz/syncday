import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// The whole library, personal and shared, including what is hidden from the
/// picker. Tapping opens the editor; drag, swipe and the context menu arrange it.
struct ActivitiesScreen: View {
    @Environment(Directory.self) private var directory
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    /// Nil until the first read, so the empty state never flashes past.
    @State private var activities: [Activity]?
    @State private var deleting: Activity?

    var body: some View {
        NavigationStack {
            content
                .background(theme.bg)
                .navigationTitle("Activities")
                .toolbar { toolbar }
        }
        .live($activities) { try ActivityRepository.library($0) }
        .confirmsActivityDeletion($deleting)
    }

    @ViewBuilder
    private var content: some View {
        switch activities {
        case nil:
            Color.clear
        case []?:
            EmptyActivities(create: create)
        case let activities?:
            let shelves = ActivityShelf.shelves(activities, groupOrder: groupOrder)
            List {
                ForEach(shelves) { shelf in
                    ActivityShelfSection(shelf: shelf, showsHeader: shelves.count > 1) { deleting = $0 }
                }
            }
            .scrollContentBackground(.hidden)
            .animation(.default, value: activities)
        }
    }

    @ToolbarContentBuilder
    private var toolbar: some ToolbarContent {
        if activities?.isEmpty == false {
            ToolbarItem(placement: .topBarLeading) { EditButton() }
        }
        ToolbarItem(placement: .topBarTrailing) {
            Button("New activity", systemImage: "plus", action: create)
                .buttonStyle(.glassProminent)
        }
    }

    private func create() {
        router.present(.newActivity)
    }

    private func groupOrder(_ a: Id, _ b: Id) -> Bool {
        let name = { (id: Id) in directory.group(id)?.group.name ?? id }
        return name(a).localizedCompare(name(b)) == .orderedAscending
    }
}
