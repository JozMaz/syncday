import SyncdayCore
import GRDB

public struct HabitRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<Habit> {
        Habit.all().live().order(Column("sortOrder"), Column("createdAt"))
    }

    /// `authorId` is left to the server, which stamps it from the signed-in account.
    @discardableResult
    public func create(_ draft: HabitDraft, audience: HabitAudience, sortOrder: Int) async throws -> Habit {
        try await database.writer.write { db in
            let now = timestamp()
            return try db.savePending(
                Habit(
                    id: newId(), draft: draft, sortOrder: sortOrder, groupId: audience.groupId,
                    assigneeId: audience.assigneeId, createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }

    /// A new habit goes after the ones already there.
    @discardableResult
    public func append(_ draft: HabitDraft, audience: HabitAudience) async throws -> Habit {
        let sortOrder = try await database.reader.read { db in try Self.active().fetchCount(db) }
        return try await create(draft, audience: audience, sortOrder: sortOrder)
    }

    public func update(_ id: Id, _ change: @Sendable @escaping (inout Habit) -> Void) async throws {
        try await database.writer.write { db in _ = try db.edit(Habit.self, id, change) }
    }

    public func delete(_ id: Id) async throws {
        try await database.writer.write { db in try db.tombstone(Habit.self, ids: [id]) }
    }

    public func find(_ id: Id) async throws -> Habit? {
        try await database.reader.read { db in try Habit.fetchOne(db, key: id) }
    }
}
