import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// One group as the viewer sees it: the group, their standing in it, and how
/// many people share it.
struct GroupSummary: Identifiable, Hashable {
    let group: ScheduleGroup
    let access: GroupAccess
    let memberCount: Int

    var id: Id { group.id }
}

/// Groups, members and profiles, kept live once for the whole signed-in app so
/// every badge, picker and permission check reads the same answer.
@Observable
final class Directory {
    private(set) var groups: [GroupSummary] = []
    private(set) var members: [GroupMember] = []
    private(set) var profiles: [Id: Profile] = [:]
    private(set) var viewerId: Id?
    private(set) var access: AccessLookup = { _ in nil }

    /// `viewerPlan` is what the viewer has right now, which their own groups
    /// carry before the server's stamp arrives with the next pull.
    func update(_ snapshot: PeopleSnapshot, viewerId: Id?, viewerPlan: Plan = .free) {
        self.viewerId = viewerId
        members = snapshot.members
        profiles = Dictionary(snapshot.profiles.map { ($0.id, $0) }, uniquingKeysWith: { _, last in last })
        let mine = Dictionary(
            members.filter { $0.userId == viewerId }.map { ($0.groupId, $0) }, uniquingKeysWith: { first, _ in first }
        )
        let counts = Dictionary(grouping: members, by: \.groupId).mapValues(\.count)
        groups = snapshot.groups.compactMap { group in
            guard let membership = mine[group.id] else { return nil }
            return GroupSummary(
                group: caughtUp(group, viewerId: viewerId, viewerPlan: viewerPlan),
                access: GroupAccess(groupId: group.id, policy: group.eventPolicy, role: membership.role),
                memberCount: counts[group.id] ?? 1
            )
        }
        .sorted { $0.group.name.localizedCompare($1.group.name) == .orderedAscending }
        access = accessLookup(groups.map(\.access))
    }

    private func caughtUp(_ group: ScheduleGroup, viewerId: Id?, viewerPlan: Plan) -> ScheduleGroup {
        guard group.ownerId == viewerId, viewerPlan.rank > group.ownerPlan.rank else { return group }
        var group = group
        group.ownerPlan = viewerPlan
        return group
    }

    /// Only the groups the viewer may add events to.
    var writable: [GroupSummary] { groups.filter { canWriteEvents($0.access) } }

    func group(_ id: Id?) -> GroupSummary? {
        id.flatMap { id in groups.first { $0.id == id } }
    }

    func members(of groupId: Id) -> [GroupMember] {
        members.filter { $0.groupId == groupId }
    }

    /// The app's half of the permission check; the server runs the same function.
    func canEdit(_ row: some SharedRow) -> Bool {
        guard let viewerId else { return true }
        return canEditShared(row, viewerId, access)
    }

    func name(of userId: Id?) -> String { displayName(userId.flatMap { profiles[$0] }) }
    func initials(of userId: Id?) -> String { SyncdayCore.initials(userId.flatMap { profiles[$0] }) }
    func colour(of userId: Id?) -> ColorKey { profileColour(id: userId ?? "", color: userId.flatMap { profiles[$0]?.color }) }
    func avatar(of userId: Id?) -> URL? { avatarURL(userId.flatMap { profiles[$0]?.avatarUrl }) }
}
