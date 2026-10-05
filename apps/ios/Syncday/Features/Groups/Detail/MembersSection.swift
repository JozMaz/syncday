import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct MembersSection: View {
    @Environment(Directory.self) private var directory
    let members: [GroupMember]
    let canManage: Bool
    let model: GroupDetailModel

    var body: some View {
        Section("People") {
            ForEach(members) { member in
                MemberRow(
                    member: member, isSelf: member.userId == directory.viewerId, canManage: canManage,
                    onSetRole: { role in Task { await model.setRole(member.userId, role) } },
                    onRemove: { Task { await model.remove(member.userId) } }
                )
            }
        }
        .themedRows()
    }
}

/// One person in the group and their role. The owner can tap anyone else to
/// let them add events, take that back, or remove them.
private struct MemberRow: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let member: GroupMember
    let isSelf: Bool
    let canManage: Bool
    let onSetRole: (MemberRole) -> Void
    let onRemove: () -> Void
    @State private var managing = false

    private var manageable: Bool { canManage && !isSelf && member.role != .owner }

    var body: some View {
        let name = directory.name(of: member.userId)
        if manageable {
            Button { managing = true } label: { content(name) }
                .tint(theme.text)
                .sensoryFeedback(.selection, trigger: managing) { _, open in open }
                .confirmationDialog(name, isPresented: $managing, titleVisibility: .visible) {
                    if member.role == .editor {
                        Button("View only") { onSetRole(.member) }
                    } else {
                        Button("Let them add events") { onSetRole(.editor) }
                    }
                    Button("Remove from group", role: .destructive, action: onRemove)
                }
        } else {
            content(name)
        }
    }

    private func content(_ name: String) -> some View {
        HStack(spacing: Spacing.md) {
            PersonAvatar(userId: member.userId)
            Text(isSelf ? String(localized: "\(name) (you)") : name)
                .textVariant(.body)
                .foregroundStyle(theme.text)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            Text(role).textVariant(.body).foregroundStyle(theme.textSecondary).contentTransition(.opacity)
            if manageable {
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
            }
        }
        .padding(.vertical, 2)
    }

    private var role: LocalizedStringKey {
        switch member.role {
        case .owner: "Owner"
        case .editor: "Can add"
        case .member: "Can view"
        }
    }
}
