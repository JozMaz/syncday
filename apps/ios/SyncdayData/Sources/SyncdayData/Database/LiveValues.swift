import SyncdayCore
import GRDB

extension AppDatabase {
    /// A fresh value every time the tables `fetch` reads from change, starting
    /// with the current one. Views iterate it in `.task`, so it stops with them.
    public func values<T: Sendable>(_ fetch: @escaping @Sendable (Database) throws -> T) -> AsyncThrowingStream<T, any Error> {
        let reader = reader
        return AsyncThrowingStream { continuation in
            let task = Task {
                do {
                    for try await value in ValueObservation.tracking(fetch).values(in: reader) {
                        continuation.yield(value)
                    }
                    continuation.finish()
                } catch {
                    continuation.finish(throwing: error)
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }

    public func values<Row: FetchableRecord & Sendable>(_ request: QueryInterfaceRequest<Row>) -> AsyncThrowingStream<[Row], any Error> {
        values { try request.fetchAll($0) }
    }

    /// Ticks after every committed write to a synced table, local or pulled.
    public func syncedTableChanges() -> AsyncStream<Void> {
        AsyncStream { continuation in
            let tables = SyncTables.synced.map { Table($0.databaseTableName) }
            let observation = DatabaseRegionObservation(tracking: tables)
            let cancellable = observation.start(in: writer, onError: { _ in continuation.finish() }, onChange: { _ in continuation.yield() })
            continuation.onTermination = { _ in cancellable.cancel() }
        }
    }

    /// Whether anything is waiting to reach the server.
    public func hasPendingChanges() async throws -> Bool {
        try await reader.read { db in
            try SyncTables.synced.contains { type in
                try Bool.fetchOne(
                    db, sql: "SELECT EXISTS (SELECT 1 FROM \(type.databaseTableName) WHERE syncStatus = 'pending')"
                ) ?? false
            }
        }
    }
}
