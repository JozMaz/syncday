import SyncdayCore

/// The roles an owner can hand out; nobody can be made owner.
public enum MemberRole: String, Codable, CaseIterable, Sendable {
    case editor, member
}

/// `PATCH /v1/groups/:id`. Working hours can be cleared; the rest only replaced.
public struct GroupPatch: Encodable, Sendable, Equatable {
    public var name: String?
    public var eventPolicy: EventPolicy?
    public var workFrom: FieldUpdate<Minutes>
    public var workTo: FieldUpdate<Minutes>

    public init(
        name: String? = nil, eventPolicy: EventPolicy? = nil,
        workFrom: FieldUpdate<Minutes> = .unchanged, workTo: FieldUpdate<Minutes> = .unchanged
    ) {
        self.name = name
        self.eventPolicy = eventPolicy
        self.workFrom = workFrom
        self.workTo = workTo
    }

    private enum CodingKeys: String, CodingKey {
        case name, eventPolicy, workFrom, workTo
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encodeIfPresent(name, forKey: .name)
        try container.encodeIfPresent(eventPolicy, forKey: .eventPolicy)
        try container.encode(workFrom, forKey: .workFrom)
        try container.encode(workTo, forKey: .workTo)
    }
}

public struct CreatedInvite: Decodable, Hashable, Sendable {
    public struct Invite: Decodable, Hashable, Sendable {
        public let id: Id
        public let email: String
        public let role: GroupRole
        public let expiresAt: Timestamp
    }

    public let invite: Invite
    public let link: String
    /// False when no mail provider is configured; the link is then the delivery.
    public let emailed: Bool
    public let groupName: String
    public let invitedByName: String?
    /// Absent from older servers; a kind this build does not know reads as a group.
    private let kind: String?

    public var inviteKind: InviteKind { kind.flatMap(InviteKind.init(rawValue:)) ?? .group }
}

/// A pending invitation as the group's owner sees it in `GET /v1/groups/:id/invites`,
/// which carries no group name or inviter, unlike `GroupInvite`.
public struct SentInvite: Decodable, Hashable, Sendable, Identifiable {
    public let id: Id
    public let email: String
    public let role: GroupRole
    public let status: InviteStatus
    public let expiresAt: Timestamp
    public let createdAt: Timestamp
}
