import GRDB

/// Device bookkeeping that never syncs. Kept in the database rather than
/// UserDefaults so wiping an account's data clears it in the same transaction.
public enum LocalStateKey: String, Sendable {
    /// The server's pull watermark, opaque to the client.
    case syncCursor
    /// The account the local rows belong to.
    case dataOwner
}

public enum LocalState {
    public static func read(_ db: Database, _ key: LocalStateKey) throws -> String? {
        try String.fetchOne(db, sql: "SELECT value FROM localState WHERE key = ?", arguments: [key.rawValue])
    }

    public static func write(_ db: Database, _ key: LocalStateKey, _ value: String?) throws {
        if let value {
            try db.execute(
                sql: "INSERT INTO localState (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                arguments: [key.rawValue, value]
            )
        } else {
            try db.execute(sql: "DELETE FROM localState WHERE key = ?", arguments: [key.rawValue])
        }
    }
}
