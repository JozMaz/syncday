import SyncdayCore
import SyncdayUI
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
            EdgeSection(title: "Groups") {
                VStack(spacing: Spacing.sm) {
                    ForEach(Array(groups.enumerated()), id: \.element.id) { index, summary in
                        GroupCard(summary: summary, memberIds: directory.members(of: summary.id).map(\.userId))
                            .appear(index: index)
                    }
                }
            }
        }

        EdgeSection(title: groups.isEmpty ? "Groups" : "Start a group") {
            StartGroupTiles(canCreate: quota.canCreate).pendingInvites(invites)
        } footer: {
            if groups.isEmpty {
                Text("A group shares one schedule with the people it involves.")
            } else if !quota.canCreate {
                Text("Free includes one group of up to 3 people. Pro lifts the limit.")
            }
        }
    }
}
