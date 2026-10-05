import SyncdayCore
import GRDB

public struct OverrideRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<OccurrenceOverride> {
        OccurrenceOverride.all().live()
    }

    static func forOccurrence(_ ruleId: Id, _ occurrenceDate: LocalDate) -> QueryInterfaceRequest<OccurrenceOverride> {
        OccurrenceOverride.filter(Column("ruleId") == ruleId && Column("occurrenceDate") == occurrenceDate)
    }

    /// Edits the one day; fields `change` leaves alone stay as they were, and start
    /// out empty (inherited from the rule) on a fresh override.
    @discardableResult
    public func modify(
        _ ruleId: Id, on date: LocalDate, _ change: @Sendable @escaping (inout OccurrenceOverride) -> Void
    ) async throws -> Id {
        try await upsert(ruleId, date, .modified, change)
    }

    @discardableResult
    public func cancel(_ ruleId: Id, on date: LocalDate) async throws -> Id {
        try await upsert(ruleId, date, .cancelled) { _ in }
    }

    public func restore(_ ruleId: Id, on date: LocalDate) async throws {
        try await database.writer.write { db in
            let ids = try Self.forOccurrence(ruleId, date).live().fetchAll(db).map(\.id)
            try db.tombstone(OccurrenceOverride.self, ids: ids)
        }
    }

    public func notes(_ ruleId: Id, on date: LocalDate) async throws -> String? {
        try await database.reader.read { db in try Self.forOccurrence(ruleId, date).live().fetchOne(db)?.notes }
    }

    /// Reuses whatever row the day already has, tombstoned or not, so restoring and
    /// editing the same day again does not pile up copies. A new row follows its
    /// rule into the rule's group, so the members see the change.
    private func upsert(
        _ ruleId: Id, _ date: LocalDate, _ status: OverrideStatus,
        _ change: @Sendable @escaping (inout OccurrenceOverride) -> Void
    ) async throws -> Id {
        try await database.writer.write { db in
            let existing = try Self.forOccurrence(ruleId, date).order(Column("deletedAt") != nil).fetchOne(db)
            if let existing {
                try db.edit(OccurrenceOverride.self, existing.id) { row in
                    change(&row)
                    row.status = status
                    row.deletedAt = nil
                }
                return existing.id
            }
            let now = timestamp()
            let groupId = try ScheduleRule.fetchOne(db, key: ruleId)?.groupId
            var row = OccurrenceOverride(
                id: newId(), ruleId: ruleId, occurrenceDate: date, status: status, groupId: groupId,
                createdAt: now, updatedAt: now
            )
            change(&row)
            row.status = status
            return try db.savePending(row, now: now).id
        }
    }
}
