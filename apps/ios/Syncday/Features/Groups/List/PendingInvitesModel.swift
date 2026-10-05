import SyncdayCore
import SyncdayData
import Observation
import SwiftUI

/// Invitations addressed to the signed-in account, and the answer in flight.
@Observable
final class PendingInvitesModel {
    private(set) var invites: [GroupInvite] = []
    private(set) var busy: Id?
    private(set) var joined = 0
    var failure: String?

    func load(_ endpoints: InviteEndpoints) async {
        invites = (try? await endpoints.pending()) ?? []
    }

    func answer(_ invite: GroupInvite, join: Bool, _ endpoints: InviteEndpoints, _ sync: SyncCoordinator) async {
        busy = invite.id
        defer { busy = nil }
        do {
            if join { _ = try await endpoints.accept(inviteId: invite.id) } else { try await endpoints.decline(inviteId: invite.id) }
            withAnimation { invites.removeAll { $0.id == invite.id } }
            guard join else { return }
            joined += 1
            await sync.syncNow()
        } catch {
            failure = error.isLimit ? String(localized: "This group is full. Ask its owner to make room or upgrade.") : error.userMessage
        }
    }
}
