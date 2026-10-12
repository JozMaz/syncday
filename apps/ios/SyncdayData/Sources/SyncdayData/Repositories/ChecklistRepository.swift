import SyncdayCore
import GRDB

public struct ChecklistRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<ChecklistItem> {
        ChecklistItem.all().live()
    }

    /// A line follows its rule into the rule's group, so every member sees it.
    public func add(_ ruleId: Id, scope occurrenceDate: LocalDate?, text: String, existing: [ChecklistItem]) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            try db.savePending(
                ChecklistItem(
                    id: newId(), ruleId: ruleId, occurrenceDate: occurrenceDate, text: text,
                    sortOrder: nextSortOrder(existing), groupId: try Self.groupId(of: ruleId, db),
                    createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }

    /// Ticking records the day, so a line shared by a series resets on the next
    /// one. A line's sub-tasks are passed along and go with it.
    public func setDone(_ ids: [Id], on doneOn: LocalDate?) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            for id in ids { _ = try db.edit(ChecklistItem.self, id, now: now) { $0.doneOn = doneOn } }
        }
    }

    public func setIndent(_ id: Id, to indent: Int) async throws {
        let level = min(max(indent, 0), ChecklistItem.maxIndent)
        try await database.writer.write { db in _ = try db.edit(ChecklistItem.self, id) { $0.indent = level == 0 ? nil : level } }
    }

    public func rename(_ id: Id, to text: String) async throws {
        try await database.writer.write { db in _ = try db.edit(ChecklistItem.self, id) { $0.text = text } }
    }

    public func remove(_ id: Id) async throws {
        try await database.writer.write { db in try db.tombstone(ChecklistItem.self, ids: [id]) }
    }

    public func items(_ ruleId: Id, scope: LocalDate?) async throws -> [ChecklistItem] {
        try await database.reader.read { db in try Self.items(ruleId, scope, db) }
    }

    /// Writes a form's draft list in one pass. The editor keeps drafts in memory so
    /// Cancel really cancels; this is the only place they reach the database.
    public func saveDrafts(_ ruleId: Id, scope: LocalDate?, _ drafts: [ChecklistDraft]) async throws {
        try await database.writer.write { db in
            let diff = diffChecklist(try Self.items(ruleId, scope, db), drafts)
            guard !diff.isEmpty else { return }
            let now = timestamp()
            let groupId = try Self.groupId(of: ruleId, db)
            for line in diff.inserts {
                try db.savePending(
                    ChecklistItem(
                        id: newId(), ruleId: ruleId, occurrenceDate: scope, text: line.text, sortOrder: line.sortOrder,
                        indent: line.indent == 0 ? nil : line.indent, groupId: groupId, createdAt: now, updatedAt: now
                    ),
                    now: now
                )
            }
            for line in diff.updates {
                try db.edit(ChecklistItem.self, line.id, now: now) { item in
                    item.text = line.text
                    item.sortOrder = line.sortOrder
                    item.indent = line.indent == 0 ? nil : line.indent
                }
            }
            try db.tombstone(ChecklistItem.self, ids: diff.removals, now: now)
        }
    }

    private static func items(_ ruleId: Id, _ scope: LocalDate?, _ db: Database) throws -> [ChecklistItem] {
        itemsForScope(try ChecklistItem.filter(Column("ruleId") == ruleId).fetchAll(db), ruleId: ruleId, scope: scope)
    }

    private static func groupId(of ruleId: Id, _ db: Database) throws -> Id? {
        try ScheduleRule.fetchOne(db, key: ruleId)?.groupId
    }
}
