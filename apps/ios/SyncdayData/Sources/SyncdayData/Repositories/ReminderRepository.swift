import SyncdayCore
import GRDB

public typealias ReminderSpec = DefaultReminder

public struct ReminderRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<Reminder> {
        Reminder.all().live()
    }

    public func replace(forRule ruleId: Id, with specs: [ReminderSpec]) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            let ids = try Reminder.all().live().filter(Column("ruleId") == ruleId).fetchAll(db).map(\.id)
            try db.tombstone(Reminder.self, ids: ids, now: now)
            for spec in specs {
                try db.savePending(
                    Reminder(id: newId(), ruleId: ruleId, anchor: spec.anchor, offsetMin: spec.offsetMin, createdAt: now, updatedAt: now),
                    now: now
                )
            }
        }
    }

    public func list(forRule ruleId: Id) async throws -> [ReminderSpec] {
        try await database.reader.read { db in
            try Reminder.all().live().filter(Column("ruleId") == ruleId && Column("enabled") == true).fetchAll(db)
                .map { ReminderSpec(anchor: $0.anchor, offsetMin: $0.offsetMin) }
        }
    }
}
