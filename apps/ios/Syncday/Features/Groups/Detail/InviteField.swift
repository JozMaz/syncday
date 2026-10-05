import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The owner's invitations: who is still pending, and a line to invite one
/// more, until the plan's seats run out.
struct InviteField: View {
    @Environment(Directory.self) private var directory
    @Environment(Entitlements.self) private var entitlements
    let memberCount: Int
    let model: GroupDetailModel

    var body: some View {
        let seats = GroupQuota(entitlements, directory).seats(members: memberCount, pending: model.invites.count)
        Section {
            ForEach(model.invites) { invite in
                PendingInviteRow(invite: invite) { Task { await model.cancelInvite(invite.id) } }
            }
            if seats.full {
                LockedRow(feature: .largeGroups, label: "Group is full")
            } else {
                EmailRow(busy: model.busy) { email in Task { await model.invite(email) } }
            }
        } header: {
            Text("Invite")
        } footer: {
            Text("\(String(localized: "\(seats.used) of \(seats.max) people")) · \(String(localized: "Type an address and send the invitation however you like."))")
        }
        .themedRows()
    }
}

/// Someone invited who has not answered yet; tapping offers to take it back.
private struct PendingInviteRow: View {
    @Environment(\.theme) private var theme
    let invite: SentInvite
    let onCancel: () -> Void
    @State private var confirming = false

    var body: some View {
        Button { confirming = true } label: {
            LabeledContent(invite.email, value: String(localized: "Invited"))
        }
        .tint(theme.text)
        .confirmationDialog(
            String(localized: "Cancel the invitation to \(invite.email)?"), isPresented: $confirming, titleVisibility: .visible
        ) {
            Button("Cancel invitation", role: .destructive, action: onCancel)
        }
    }
}

/// An address typed straight into the list; sending it creates the invitation.
private struct EmailRow: View {
    @Environment(\.theme) private var theme
    let busy: Bool
    let onSubmit: (String) -> Void
    @State private var draft = ""

    var body: some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: "envelope").font(.system(size: 18)).foregroundStyle(theme.accent)
            TextField("Email", text: $draft, prompt: Text(verbatim: "name@example.com").foregroundStyle(theme.textTertiary))
                .foregroundStyle(theme.text)
                .keyboardType(.emailAddress)
                .textContentType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.send)
                .onSubmit(commit)
        }
        .disabled(busy)
        .opacity(busy ? 0.4 : 1)
    }

    private func commit() {
        let email = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard isEmail(email) else { return }
        draft = ""
        onSubmit(email)
    }
}
