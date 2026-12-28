import SyncdayCore
import SyncdayData

extension ShareSheet {
    /// Creating an invitation and handing over its link are one step: with no
    /// mail provider configured the link is the only way it reaches anyone.
    static func present(_ invite: CreatedInvite) async {
        await present(inviteMessage(invite.groupName, invite.link, from: invite.invitedByName, kind: invite.inviteKind))
    }
}
