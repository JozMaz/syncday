import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Who in a group is busy when on one day, and the times they are all free.
struct TeamScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let teamId: Id
    @State private var date = DemoToday.selection ?? today(in: .current)
    @State private var model = AvailabilityModel()

    var body: some View {
        let summary = directory.group(teamId)
        let locked = model.locked || summary.map { !isPro($0.group.ownerPlan) } == true
        NavigationStack {
            Form {
                if locked {
                    TeamLocked(isOwner: summary?.group.ownerId == directory.viewerId)
                } else {
                    Section {
                        AvailabilityBoard(groupId: teamId, members: model.members, loading: model.loading)
                    } header: {
                        Text(toInstant(date, 0, in: .current).formatted(.dateTime.weekday(.wide).day().month(.abbreviated)))
                            .contentTransition(.numericText())
                    } footer: {
                        Text("Coloured blocks are group events. Grey is private time, shown only by people who share it.")
                    }
                    .themedRows()
                    if let error = model.error {
                        Section { Text(error).textVariant(.caption).foregroundStyle(theme.danger) }.themedRows()
                    }
                    if !model.loading, !model.members.isEmpty {
                        FindTime(groupId: teamId, date: date, members: model.members)
                            .id("\(date):\(model.members.count)")
                    }
                }
            }
            .themedForm()
            .demoScroll()
            .navigationTitle(summary?.group.name ?? String(localized: "Team"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbar(locked: locked) }
            .sensoryFeedback(.selection, trigger: date)
            .animation(.snappy, value: model.loading)
            .task(id: date) { await model.load(groupId: teamId, date: date, TeamEndpoints(api: environment.api)) }
        }
    }

    @ToolbarContentBuilder
    private func toolbar(locked: Bool) -> some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("Close", systemImage: "xmark") { dismiss() }
        }
        if !locked {
            ToolbarItemGroup(placement: .primaryAction) {
                Button("Previous day", systemImage: "chevron.left") { withAnimation { date = date.adding(days: -1) } }
                Button("Next day", systemImage: "chevron.right") { withAnimation { date = date.adding(days: 1) } }
            }
        }
    }
}
