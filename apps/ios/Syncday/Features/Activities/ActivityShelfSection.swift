import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One shelf of the library. Drag reorders it, a swipe or the context menu
/// deletes; a group shelf the viewer may only read offers neither.
struct ActivityShelfSection: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let shelf: ActivityShelf
    /// The personal shelf only needs a heading once group shelves sit under it.
    let showsHeader: Bool
    let delete: (Activity) -> Void

    var body: some View {
        Section {
            ForEach(shelf.activities) { activity in
                let editable = directory.canEdit(activity)
                ActivityListRow(activity: activity) { router.present(.activity(activity.id)) }
                    .contextMenu { if editable { menu(activity) } }
                    .moveDisabled(!editable)
                    .deleteDisabled(!editable)
            }
            .onMove(perform: move)
            .onDelete { offsets in
                if let index = offsets.first { delete(shelf.activities[index]) }
            }
        } header: {
            if showsHeader { header }
        }
    }

    @ViewBuilder
    private var header: some View {
        if let groupId = shelf.groupId {
            HStack(spacing: Spacing.sm) {
                GroupDot(groupId: groupId)
                Text(directory.group(groupId)?.group.name ?? String(localized: "Groups"))
            }
        } else {
            Text("Personal")
        }
    }

    @ViewBuilder
    private func menu(_ activity: Activity) -> some View {
        Button("Edit", systemImage: "pencil") { router.present(.activity(activity.id)) }
        Toggle(isOn: .shownInPicker(activity, in: environment.database)) { Label("Show in picker", systemImage: "eye") }
        Divider()
        Button("Delete", systemImage: "trash", role: .destructive) { delete(activity) }
    }

    private func move(_ from: IndexSet, _ to: Int) {
        var ids = shelf.activities.map(\.id)
        ids.move(fromOffsets: from, toOffset: to)
        let repository = ActivityRepository(environment.database)
        Task { try? await repository.reorder(ids) }
    }
}
