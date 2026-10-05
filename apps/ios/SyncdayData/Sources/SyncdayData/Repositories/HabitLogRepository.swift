import SyncdayCore
import GRDB

public struct HabitLogRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func since(_ date: LocalDate) -> QueryInterfaceRequest<HabitLog> {
        HabitLog.all().live().filter(Column("date") >= date)
    }

    /// The log goes to the habit's group, so the people who set it can see progress.
    public func log(_ habit: Habit, on date: LocalDate, minute: Minutes, amount: Int) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            try db.savePending(
                HabitLog(
                    id: newId(), habitId: habit.id, date: date, amount: amount, minute: minute, groupId: habit.groupId,
                    createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }

    /// Takes back the most recent log of the day; a no-op when there is none.
    /// Only the viewer's own logs, or ones the server has not stamped yet.
    public func undoLast(_ habitId: Id, on date: LocalDate, viewerId: Id?) async throws {
        try await database.writer.write { db in
            let authorId = Column("authorId")
            let mine = viewerId.map { authorId == nil || authorId == $0 } ?? (authorId == nil)
            let last = try HabitLog.all().live()
                .filter(Column("habitId") == habitId && Column("date") == date && mine)
                .order(Column("createdAt").desc)
                .fetchOne(db)
            if let last { try db.tombstone(HabitLog.self, ids: [last.id]) }
        }
    }
}
