public enum GroupLimitCode: String, CaseIterable, Codable, Hashable, Sendable {
    case groupLimit = "group_limit"
    case memberLimit = "member_limit"
}

public struct GroupLimits: Hashable, Sendable {
    /// `Int.max` stands in for no limit.
    public var maxOwnedGroups: Int
    /// Includes the owner.
    public var maxMembers: Int

    public init(maxOwnedGroups: Int, maxMembers: Int) {
        self.maxOwnedGroups = maxOwnedGroups
        self.maxMembers = maxMembers
    }

    static let free = GroupLimits(maxOwnedGroups: 1, maxMembers: 3)
    /// Room for a family; a team or a club grows into Team.
    static let pro = GroupLimits(maxOwnedGroups: .max, maxMembers: 8)
    static let team = GroupLimits(maxOwnedGroups: .max, maxMembers: 50)
}

/// Always the owner's plan: joining a group is free, running one is what is paid for.
public func groupLimits(_ plan: Plan) -> GroupLimits {
    switch plan {
    case .free: .free
    case .pro: .pro
    case .team: .team
    }
}

public struct Seats: Hashable, Sendable {
    /// Active members, the owner included.
    public var members: Int
    /// Invitations still waiting for an answer; each holds a seat.
    public var pending: Int

    public init(members: Int, pending: Int) {
        self.members = members
        self.pending = pending
    }
}

public func seatsLeft(_ plan: Plan, _ seats: Seats) -> Int {
    max(0, groupLimits(plan).maxMembers - seats.members - seats.pending)
}

public func canCreateGroup(_ plan: Plan, ownedCount: Int) -> Bool {
    ownedCount < groupLimits(plan).maxOwnedGroups
}

public func canInvite(_ plan: Plan, _ seats: Seats) -> Bool {
    seatsLeft(plan, seats) > 0
}

/// Pending seats are left out: the invitation being accepted already held one of them.
public func canJoin(_ plan: Plan, members: Int) -> Bool {
    members < groupLimits(plan).maxMembers
}
