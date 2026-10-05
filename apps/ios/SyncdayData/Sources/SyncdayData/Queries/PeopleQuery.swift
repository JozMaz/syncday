import SyncdayCore
import GRDB

/// The groups the viewer belongs to and everyone they share them with.
public struct PeopleSnapshot: Hashable, Sendable {
    public var groups: [ScheduleGroup] = []
    public var members: [GroupMember] = []
    public var profiles: [Profile] = []

    public init() {}

    public static func fetch(_ db: Database) throws -> PeopleSnapshot {
        var snapshot = PeopleSnapshot()
        snapshot.groups = try GroupRepository.active().fetchAll(db)
        snapshot.members = try GroupRepository.members().fetchAll(db)
        snapshot.profiles = try GroupRepository.profiles().fetchAll(db)
        return snapshot
    }
}
