import Foundation
/// A viewer's standing in one group: the policy it runs under and their role.
public struct GroupAccess: Hashable, Sendable {
    public var groupId: Id
    public var policy: EventPolicy
    public var role: GroupRole

    public init(groupId: Id, policy: EventPolicy, role: GroupRole) {
        self.groupId = groupId
        self.policy = policy
        self.role = role
    }
}

/// Looks up the viewer's standing, or nil when they are not a member.
public typealias AccessLookup = @Sendable (Id) -> GroupAccess?

public func accessLookup(_ entries: [GroupAccess]) -> AccessLookup {
    let byId = Dictionary(entries.map { ($0.groupId, $0) }, uniquingKeysWith: { _, last in last })
    return { byId[$0] }
}

/// Whether this person may add or change events in the group. The owner always
/// may — a group whose owner locked themselves out would need a support ticket
/// to fix.
public func canWriteEvents(_ access: GroupAccess?) -> Bool {
    guard let access else { return false }
    if access.role == .owner { return true }

    switch access.policy {
    case .owner: return false
    case .editors: return access.role == .editor
    case .everyone: return true
    }
}

/// Renaming, changing the policy, inviting and removing people are owner-only.
public func canManageGroup(_ access: GroupAccess?) -> Bool {
    access?.role == .owner
}

/// Anything that syncs and can belong to a group. Personal rows carry a nil
/// `groupId`; `authorId` is nil only for rows created before the account
/// existed, which are by definition the viewer's own.
public protocol SharedRow {
    var groupId: Id? { get }
    var authorId: Id? { get }
}

extension Activity: SharedRow {}
extension ScheduleRule: SharedRow {}
extension OccurrenceOverride: SharedRow {}
extension ChecklistItem: SharedRow {}

/// The single edit decision, used by the app to hide controls and by the server
/// to reject writes. Both sides asking the same function is what keeps the two
/// from drifting apart.
public func canEditShared(_ row: some SharedRow, _ viewerId: Id, _ access: AccessLookup) -> Bool {
    guard let groupId = row.groupId else { return row.authorId == nil || row.authorId == viewerId }
    return canWriteEvents(access(groupId))
}

/// Moving an event between personal and a group, or between groups. Needs the
/// right to edit it where it is now *and* the right to write where it is going,
/// so nobody can push an event into a group they only read.
public func canMoveShared(
    _ row: some SharedRow, _ target: Id?, _ viewerId: Id, _ access: AccessLookup
) -> Bool {
    if !canEditShared(row, viewerId, access) { return false }
    if target == row.groupId { return true }
    guard let target else { return true }
    return canWriteEvents(access(target))
}

public func policySummary(_ policy: EventPolicy) -> String {
    switch policy {
    case .owner: String(localized: "Only the owner can add events", comment: "Who can add events to a group")
    case .editors: String(localized: "The owner and chosen members can add events", comment: "Who can add events to a group")
    case .everyone: String(localized: "Everyone can add events", comment: "Who can add events to a group")
    }
}

public struct AccessDescription: Hashable, Sendable {
    public var canWrite: Bool
    public var canManage: Bool
    public var summary: String

    public init(canWrite: Bool, canManage: Bool, summary: String) {
        self.canWrite = canWrite
        self.canManage = canManage
        self.summary = summary
    }
}

public func describeAccess(_ access: GroupAccess?) -> AccessDescription {
    let canWrite = canWriteEvents(access)
    return AccessDescription(
        canWrite: canWrite,
        canManage: canManageGroup(access),
        summary: canWrite
            ? String(localized: "You can add and edit events", comment: "Your role in a group")
            : String(localized: "You can view events", comment: "Your role in a group")
    )
}

extension DaySegment: SharedRow {}
