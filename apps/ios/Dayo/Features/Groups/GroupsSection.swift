import DayoCore
import DayoUI
import SwiftUI

/// The groups part of Settings, as List content: invitations waiting for an
/// answer, the viewer's groups, and tiles to start another. It pushes
/// `GroupRoute`s, so the stack around it needs `.groupDestinations()`.
struct GroupsSection: View {
    @Environment(Directory.self) private var directory
    @Environment(Entitlements.self) private var entitlements
    @State private var invites = PendingInvitesModel()

    var body: some View {
        let groups = directory.groups
        let quota = GroupQuota(entitlements, directory)

        PendingInvites(model: invites)

        if !groups.isEmpty {
            Section("Groups") {
                ForEach(Array(groups.enumerated()), id: \.element.id) { index, summary in
                    GroupCard(summary: summary, memberIds: directory.members(of: summary.id).map(\.userId))
                        .appear(index: index)
                }
                .cardRow()
            }
        }

        Section {
            StartGroupTiles(canCreate: quota.canCreate).cardRow().pendingInvites(invites)
        } header: {
            Text(groups.isEmpty ? "Groups" : "Start a group")
        } footer: {
            if groups.isEmpty {
                Text("A group shares one schedule with the people it involves.")
            } else if !quota.canCreate {
                Text("Free includes one group of up to 3 people. Pro lifts the limit.")
            }
        }
    }
}

extension View {
    /// A List row that draws its own card: no row background or insets.
    func cardRow() -> some View {
        listRowInsets(EdgeInsets(top: Spacing.xs, leading: 0, bottom: Spacing.xs, trailing: 0))
            .listRowBackground(Color.clear)
            .listRowSeparator(.hidden)
    }
}
