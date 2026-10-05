import SyncdayCore
import Foundation
import GRDB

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

    static func decode<T: Decodable>(_ type: T.Type, _ json: Any?) throws -> [T] {
        guard let json, JSONSerialization.isValidJSONObject(json) else { return [] }
        return try JSONDecoder().decode([T].self, from: JSONSerialization.data(withJSONObject: json))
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
