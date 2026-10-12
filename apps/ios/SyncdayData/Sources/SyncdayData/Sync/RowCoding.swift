import SyncdayCore
import Foundation
import GRDB
import os

/// A pending row on its way to the server, with what is needed to mark it synced
/// afterwards only if it was not edited again while the request was in flight.
/// `json` is an immutable tree from JSONSerialization, safe to hand across tasks.
struct OutgoingRow: @unchecked Sendable {
    let table: String
    let id: Id
    let updatedAt: Timestamp
    let json: Any
}

enum RowCoding {
    static func pending<T: SyncedRecord>(_ type: T.Type, _ db: Database) throws -> [OutgoingRow] {
        try T.filter(Column("syncStatus") == SyncStatus.pending.rawValue).fetchAll(db).map { row in
            OutgoingRow(
                table: T.databaseTableName, id: row.id, updatedAt: row.updatedAt,
                json: try JSONSerialization.jsonObject(with: JSONEncoder().encode(row))
            )
        }
    }

    /// Decodes pulled rows one at a time, so a row this build cannot read is
    /// skipped instead of stopping sync for everything else. The log names the
    /// table and the field, never what the row holds.
    static func decode<T: Decodable>(_ type: T.Type, _ json: Any?, table: String) -> [T] {
        guard let rows = json as? [Any] else { return [] }
        let decoder = JSONDecoder()
        return rows.compactMap { row in
            guard JSONSerialization.isValidJSONObject(row) else {
                skip(table, "not a row")
                return nil
            }
            do {
                return try decoder.decode(T.self, from: JSONSerialization.data(withJSONObject: row))
            } catch {
                skip(table, reason(error))
                return nil
            }
        }
    }

    private static let log = Logger(subsystem: "com.josh.Syncday", category: "sync")

    private static func skip(_ table: String, _ reason: String) {
        log.error("Skipped an unreadable \(table, privacy: .public) row: \(reason, privacy: .public)")
    }

    private static func reason(_ error: any Error) -> String {
        let path = { (keys: [any CodingKey]) in keys.map(\.stringValue).joined(separator: ".") }
        switch error {
        case DecodingError.keyNotFound(let key, let context):
            return "missing \(path(context.codingPath + [key]))"
        case DecodingError.typeMismatch(_, let context), DecodingError.valueNotFound(_, let context),
             DecodingError.dataCorrupted(let context):
            return "bad \(path(context.codingPath))"
        default:
            return "not a row"
        }
    }
}

/// What the device already has of a row, enough for last-write-wins.
private struct LocalStamp: SyncRow {
    let id: Id
    let updatedAt: Timestamp
    var deletedAt: Timestamp? { nil }
}

enum RowMerge {
    /// Applies the rows that are newer than what the device holds. A pulled row
    /// is the server's copy, so it lands as `synced`.
    static func apply<T: PersistableRecord & SyncRow>(_ rows: [T], tracked: Bool, _ db: Database) throws -> Int {
        guard !rows.isEmpty else { return 0 }
        let table = T.databaseTableName
        let placeholders = Array(repeating: "?", count: rows.count).joined(separator: ",")
        let local = try Row.fetchAll(
            db, sql: "SELECT id, updatedAt FROM \(table) WHERE id IN (\(placeholders))",
            arguments: StatementArguments(rows.map(\.id))
        ).map { LocalStamp(id: $0["id"], updatedAt: $0["updatedAt"]) }

        let plan = planMerge(local, rows)
        for row in plan.apply {
            try row.upsert(db)
            if tracked {
                try db.execute(sql: "UPDATE \(table) SET syncStatus = 'synced' WHERE id = ?", arguments: [row.id])
            }
        }
        return plan.apply.count
    }
}
