import Foundation

public let inviteTtlDays = 14

/// Invitations are matched to accounts by address, so the address has to be
/// stored in one shape. Gmail-style dot and plus tricks are deliberately left
/// alone: two addresses that differ are treated as two people.
public func normaliseEmail(_ email: String) -> String {
    email.trimmed.lowercased()
}

/// The longest address SMTP allows; anything longer is refused before matching.
public let maxEmailLength = 254

/// Dots are kept out of the domain's labels so the pattern cannot backtrack on
/// a long run of dots; it matches the server's check.
public func isEmail(_ value: String) -> Bool {
    let email = normaliseEmail(value)
    return email.count <= maxEmailLength && email.wholeMatch(of: /[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+/) != nil
}

public func inviteExpiry(now: Date = .now) -> Date {
    now.addingTimeInterval(TimeInterval(inviteTtlDays * 86_400))
}

public func isInviteUsable(status: InviteStatus, expiresAt: Timestamp, now: Date = .now) -> Bool {
    guard status == .pending, let expiry = parseInstant(expiresAt) else { return false }
    return expiry > now
}

extension GroupInvite {
    public func isUsable(now: Date = .now) -> Bool {
        isInviteUsable(status: status, expiresAt: expiresAt, now: now)
    }
}

public func inviteMessage(_ groupName: String, _ link: String, from: String?) -> String {
    let sentence = if let from, !from.isEmpty {
        String(localized: "\(from) invited you to the “\(groupName)” schedule on Syncday.", comment: "Invite message shared by text; the inviter's name and the group's name")
    } else {
        String(localized: "You're invited to the “\(groupName)” schedule on Syncday.", comment: "Invite message shared by text; the group's name")
    }
    return "\(sentence)\n\n\(link)"
}

/// ISO-8601 with or without fractional seconds, as the server and JS both write it.
public func parseInstant(_ value: Timestamp) -> Date? {
    (try? Date(value, strategy: Date.ISO8601FormatStyle(includingFractionalSeconds: true)))
        ?? (try? Date(value, strategy: Date.ISO8601FormatStyle()))
}
