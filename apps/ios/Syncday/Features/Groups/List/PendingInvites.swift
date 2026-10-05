import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Invitations addressed to the signed-in account's own address. The share link
/// is the other way in; this is the one that works when the link never arrives.
struct PendingInvites: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.theme) private var theme
    let model: PendingInvitesModel

    var body: some View {
        ForEach(model.invites) { invite in
            Section {
                Text(message(invite)).textVariant(.body).foregroundStyle(theme.text)
                Button("Join") { answer(invite, join: true) }
                Button("Decline", role: .destructive) { answer(invite, join: false) }
            } header: {
                if invite.id == model.invites.first?.id { Text("Invitations") }
            }
            .disabled(model.busy == invite.id)
            .themedRows()
        }
    }

    private func answer(_ invite: GroupInvite, join: Bool) {
        Task { await model.answer(invite, join: join, InviteEndpoints(api: environment.api), sync) }
    }

    private func message(_ invite: GroupInvite) -> String {
        if let name = invite.invitedByName, !name.isEmpty {
            return String(localized: "\(name) invited you to \(invite.groupName).")
        }
        return String(localized: "You have been invited to \(invite.groupName).")
    }
}

extension View {
    /// Loads the invitations and reports how answering went. Attach to a row
    /// that is always there: modifiers on an empty ForEach never run.
    func pendingInvites(_ model: PendingInvitesModel) -> some View {
        modifier(PendingInvitesHost(model: model))
    }
}

private struct PendingInvitesHost: ViewModifier {
    @Environment(AppEnvironment.self) private var environment
    @Bindable var model: PendingInvitesModel

    func body(content: Content) -> some View {
        content
            .task { await model.load(InviteEndpoints(api: environment.api)) }
            .sensoryFeedback(.success, trigger: model.joined)
            .alert(model.failure ?? "", isPresented: Binding(presenting: $model.failure)) {}
    }
}
