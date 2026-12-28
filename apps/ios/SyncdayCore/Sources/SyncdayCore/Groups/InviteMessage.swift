import Foundation

/// How a shared invitation is worded; the server picks it from the inviter's account type.
public enum InviteKind: String, Sendable {
    case family, team, group
}

/// One short line and the link under it, which chat apps turn into a card.
public func inviteMessage(_ groupName: String, _ link: String, from: String?, kind: InviteKind) -> String {
    "\(inviteLine(groupName, from: from, kind: kind))\n\n\(link)"
}

private func inviteLine(_ group: String, from: String?, kind: InviteKind) -> String {
    guard let from, !from.isEmpty else {
        return switch kind {
        case .family: String(localized: "You're invited to the “\(group)” family on Syncday 🏡", comment: "Invite shared by text; the group's name. Keep the emoji")
        case .team: String(localized: "You're invited to the “\(group)” team on Syncday 👥", comment: "Invite shared by text; the group's name. Keep the emoji")
        case .group: String(localized: "You're invited to the “\(group)” group on Syncday 👋", comment: "Invite shared by text; the group's name. Keep the emoji")
        }
    }
    return switch kind {
    case .family: String(localized: "\(from) invited you to the “\(group)” family on Syncday 🏡", comment: "Invite shared by text; the inviter's name and the group's name. Keep the emoji")
    case .team: String(localized: "\(from) invited you to the “\(group)” team on Syncday 👥", comment: "Invite shared by text; the inviter's name and the group's name. Keep the emoji")
    case .group: String(localized: "\(from) invited you to the “\(group)” group on Syncday 👋", comment: "Invite shared by text; the inviter's name and the group's name. Keep the emoji")
    }
}
