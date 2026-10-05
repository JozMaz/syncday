/// A member's standing in a group. `owner` is the person who created it and can
/// always do everything; `editor` is someone the owner has singled out; `member`
/// is everyone else.
public enum GroupRole: String, CaseIterable, Codable, Hashable, Sendable {
    case owner, editor, member
}

/// Who the group lets add and change events. Deliberately a group-wide setting
/// rather than a per-event one: a shared calendar where each event has its own
/// rules is impossible to reason about.
public enum EventPolicy: String, CaseIterable, Codable, Hashable, Sendable {
    case owner, editors, everyone
}

/// Named `ScheduleGroup` rather than `Group` so it never collides with SwiftUI's `Group`.
public struct ScheduleGroup: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var name: String
    public var ownerId: Id
    public var eventPolicy: EventPolicy
    /// The owner's plan, which is what unlocks shared Pro features for everyone in it.
    public var ownerPlan: Plan
    /// Working hours as minutes of the day; nil when the group keeps none.
    public var workFrom: Minutes?
    public var workTo: Minutes?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, name: String, ownerId: Id, eventPolicy: EventPolicy, ownerPlan: Plan,
        workFrom: Minutes? = nil, workTo: Minutes? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.name = name
        self.ownerId = ownerId
        self.eventPolicy = eventPolicy
        self.ownerPlan = ownerPlan
        self.workFrom = workFrom
        self.workTo = workTo
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(name, forKey: .name)
        try container.encode(ownerId, forKey: .ownerId)
        try container.encode(eventPolicy, forKey: .eventPolicy)
        try container.encode(ownerPlan, forKey: .ownerPlan)
        try container.encode(workFrom, forKey: .workFrom)
        try container.encode(workTo, forKey: .workTo)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public struct GroupMember: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var groupId: Id
    public var userId: Id
    public var role: GroupRole
    /// Whether the group may see when this member is busy with their own plans.
    public var shareBusy: Bool
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, groupId: Id, userId: Id, role: GroupRole, shareBusy: Bool,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.groupId = groupId
        self.userId = userId
        self.role = role
        self.shareBusy = shareBusy
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(userId, forKey: .userId)
        try container.encode(role, forKey: .role)
        try container.encode(shareBusy, forKey: .shareBusy)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public enum InviteStatus: String, CaseIterable, Codable, Hashable, Sendable {
    case pending, accepted, revoked
}

/// What the invited person sees before they decide; never carries the token.
public struct GroupInvite: Identifiable, Codable, Hashable, Sendable {
    public var id: Id
    public var groupId: Id
    public var groupName: String
    public var email: String
    public var invitedByName: String?
    public var role: GroupRole
    public var status: InviteStatus
    public var expiresAt: Timestamp
    public var createdAt: Timestamp

    public init(
        id: Id, groupId: Id, groupName: String, email: String, invitedByName: String? = nil,
        role: GroupRole, status: InviteStatus, expiresAt: Timestamp, createdAt: Timestamp
    ) {
        self.id = id
        self.groupId = groupId
        self.groupName = groupName
        self.email = email
        self.invitedByName = invitedByName
        self.role = role
        self.status = status
        self.expiresAt = expiresAt
        self.createdAt = createdAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(groupName, forKey: .groupName)
        try container.encode(email, forKey: .email)
        try container.encode(invitedByName, forKey: .invitedByName)
        try container.encode(role, forKey: .role)
        try container.encode(status, forKey: .status)
        try container.encode(expiresAt, forKey: .expiresAt)
        try container.encode(createdAt, forKey: .createdAt)
    }
}
