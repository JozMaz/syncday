import SyncdayCore
import GRDB

/// Groups, their members and profiles are the server's: they arrive through pull,
/// and the device only ever mirrors or forgets them.
public struct GroupRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<ScheduleGroup> {
        ScheduleGroup.all().live()
    }

    public static func members() -> QueryInterfaceRequest<GroupMember> {
        GroupMember.all().live()
    }

    public static func profiles() -> QueryInterfaceRequest<Profile> {
        Profile.all()
    }

    public func ids() async throws -> [Id] {
        try await database.reader.read { db in try Self.active().fetchAll(db).map(\.id) }
    }

    public func activities(inGroups groupIds: [Id]) async throws -> [Activity] {
        guard !groupIds.isEmpty else { return [] }
        return try await database.reader.read { db in
            try Activity.all().live().filter(groupIds.contains(Column("groupId"))).fetchAll(db)
        }
    }

    public func get(_ id: Id) async throws -> ScheduleGroup? {
        try await database.reader.read { db in try ScheduleGroup.fetchOne(db, key: id) }
    }

    /// Puts a group and the caller's membership into the mirror straight away.
    ///
    /// The mirror is normally filled by a pull, but a round already in flight would
    /// not include a group created a moment ago — and the screen that opens next
    /// reads the mirror, so it would find nothing there.
    public func mirror(_ group: ScheduleGroup, member: GroupMember) async throws {
        try await database.writer.write { db in
            try group.upsert(db)
            try member.upsert(db)
        }
    }

    /// Drops one group the account has just deleted or left, straight away. The
    /// next pull would do the same through `purgeLeftGroups`, but the screen should
    /// not have to wait on the network to show the group gone.
    public func forget(_ groupId: Id) async throws {
        try await database.writer.write { db in
            for table in SyncTables.groupScoped {
                try db.execute(sql: "DELETE FROM \(table) WHERE groupId = ?", arguments: [groupId])
            }
            try db.execute(sql: "DELETE FROM groupMembers WHERE groupId = ?", arguments: [groupId])
            try db.execute(sql: "DELETE FROM groups WHERE id = ?", arguments: [groupId])
        }
    }
}
