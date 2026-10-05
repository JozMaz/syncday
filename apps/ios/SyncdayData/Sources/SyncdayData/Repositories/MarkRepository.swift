import SyncdayCore
import GRDB

public struct MarkRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<OccurrenceMark> {
        OccurrenceMark.all().live()
    }

    private static func forOccurrence(_ ruleId: Id, _ occurrenceDate: LocalDate) -> QueryInterfaceRequest<OccurrenceMark> {
        OccurrenceMark.filter(Column("ruleId") == ruleId && Column("occurrenceDate") == occurrenceDate)
    }

    /// Every row the day already has takes the new outcome, tombstoned ones
    /// included, so copies made on two devices offline cannot disagree.
    public func mark(_ ruleId: Id, on date: LocalDate, _ outcome: MarkOutcome) async throws {
        try await database.writer.write { db in try Self.mark(ruleId, on: date, outcome, db) }
    }

    static func mark(_ ruleId: Id, on date: LocalDate, _ outcome: MarkOutcome, _ db: Database) throws {
        let now = timestamp()
        let existing = try forOccurrence(ruleId, date).fetchAll(db)
        guard existing.isEmpty else {
            for row in existing {
                try db.edit(OccurrenceMark.self, row.id, now: now) { mark in
                    mark.outcome = outcome
                    mark.deletedAt = nil
                }
            }
            return
        }
        try db.savePending(
            OccurrenceMark(id: newId(), ruleId: ruleId, occurrenceDate: date, outcome: outcome, createdAt: now, updatedAt: now),
            now: now
        )
    }

    public func clear(_ ruleId: Id, on date: LocalDate) async throws {
        try await database.writer.write { db in
            let ids = try Self.forOccurrence(ruleId, date).live().fetchAll(db).map(\.id)
            try db.tombstone(OccurrenceMark.self, ids: ids)
        }
    }
}
