import SyncdayCore
import Foundation
import GRDB

public enum SyncOutcome: Equatable, Sendable {
    case synced(pushed: Int, pulled: Int, rejected: Int)
    case skipped
    case offline
    case signedOut
    case failed(String)
}

/// Push local edits, then pull everything newer than the cursor. Only one round
/// runs at a time; a caller arriving mid-round shares its result.
public actor SyncEngine {
    /// Rows per push request, so a long offline stretch never builds one huge body.
    static let pushBatchSize = 500
    /// Pages per round, a guard against a cursor that never advances.
    static let maxPullPages = 50

    private let database: AppDatabase
    private let api: APIClient
    private var current: Task<SyncOutcome, Never>?
    private var paused = false

    public init(database: AppDatabase, api: APIClient) {
        self.database = database
        self.api = api
    }

    /// Joins a round already running, or starts one.
    @discardableResult
    public func sync() async -> SyncOutcome {
        if let current { return await current.value }
        return await start()
    }

    /// Waits for a running round, then runs a fresh one, for when something has
    /// just changed and the running round may have missed it.
    @discardableResult
    public func syncNow() async -> SyncOutcome {
        if let current { _ = await current.value }
        return await sync()
    }

    /// Holds sync off while a sign-in swaps the local data underneath it.
    public func duringAccountSwitch<T: Sendable>(_ body: @Sendable () async throws -> T) async rethrows -> T {
        if let current { _ = await current.value }
        paused = true
        defer { paused = false }
        return try await body()
    }

    private func start() async -> SyncOutcome {
        guard !paused, api.hasSession else { return .skipped }
        let task = Task { await run() }
        current = task
        let outcome = await task.value
        current = nil
        return outcome
    }

    private func run() async -> SyncOutcome {
        do {
            guard let owner = try await database.reader.read(AccountData.owner) else { return .skipped }
            let firstRound = try await database.reader.read { try LocalState.read($0, .syncCursor) } == nil
            if firstRound {
                // Pull before pushing anything, so a returning person's own rows
                // arrive before the starter data is considered.
                _ = try await pull()
                try await database.writer.write { try AccountData.seedIfEmpty($0, userId: owner) }
            }
            let (pushed, rejected) = try await push()
            let pulled = try await pull()
            try await database.writer.write(AccountData.dropOrphanedPlans)
            return .synced(pushed: pushed, pulled: pulled, rejected: rejected)
        } catch let error as APIError {
            switch error {
            case .offline: return .offline
            case .signedOut: return .signedOut
            case .http(let status, let message, _, _): return .failed(message ?? "HTTP \(status)")
            }
        } catch {
            return .failed(String(describing: error))
        }
    }

    private func push() async throws -> (pushed: Int, rejected: Int) {
        let outgoing = try await database.reader.read { db in
            try SyncTables.synced.flatMap { try RowCoding.pending($0, db) }
        }
        var pushed = 0
        var rejected = 0
        for start in stride(from: 0, to: outgoing.count, by: Self.pushBatchSize) {
            let batch = Array(outgoing[start..<min(start + Self.pushBatchSize, outgoing.count)])
            let refused = try await send(batch)
            try await database.writer.write { db in
                for row in batch where refused[row.table]?.contains(row.id) != true {
                    try db.execute(
                        sql: "UPDATE \(row.table) SET syncStatus = 'synced' WHERE id = ? AND updatedAt = ?",
                        arguments: [row.id, row.updatedAt]
                    )
                }
                // The server keeps its own copy of a refused row, so drop ours and
                // pull from the start: the server's version comes back down.
                for (table, ids) in refused where !ids.isEmpty {
                    for id in ids { try db.execute(sql: "DELETE FROM \(table) WHERE id = ?", arguments: [id]) }
                    try LocalState.write(db, .syncCursor, nil)
                }
            }
            pushed += batch.count
            rejected += refused.values.reduce(0) { $0 + $1.count }
        }
        return (pushed - rejected, rejected)
    }

    private func send(_ batch: [OutgoingRow]) async throws -> [String: Set<Id>] {
        let byTable = Dictionary(grouping: batch, by: \.table)
        let body = try JSONSerialization.data(withJSONObject: ["changes": byTable.mapValues { $0.map(\.json) }])
        let data = try await api.sendData(.post, "/v1/sync/push", json: body)
        let result = try JSONDecoder().decode(PushResult.self, from: data)
        return Self.refusals(result.rejected, sent: byTable.mapValues { Set($0.map(\.id)) })
    }

    /// The only table names that ever reach SQL from a server reply.
    static let syncedTables = Set(SyncTables.synced.map { $0.databaseTableName })

    /// A refusal counts only for a row this batch sent, in a table the app
    /// syncs: the name goes into SQL, and a confused reply must delete nothing else.
    static func refusals(_ rejected: [String: [Id]], sent: [String: Set<Id>]) -> [String: Set<Id>] {
        rejected.reduce(into: [:]) { result, entry in
            guard syncedTables.contains(entry.key), let ids = sent[entry.key] else { return }
            let refused = ids.intersection(entry.value)
            if !refused.isEmpty { result[entry.key] = refused }
        }
    }

    private func pull() async throws -> Int {
        var pulled = 0
        for _ in 0..<Self.maxPullPages {
            let cursor = try await database.reader.read { try LocalState.read($0, .syncCursor) }
            let query = cursor.map { [URLQueryItem(name: "since", value: $0)] } ?? []
            let data = try await api.sendData(.get, "/v1/sync/pull", query: query)
            let page = try PullPage(data)
            pulled += try await database.writer.write { db in
                var applied = 0
                for type in SyncTables.mirrored {
                    applied += try Self.apply(type, page.changes[type.databaseTableName], tracked: false, db)
                }
                for type in SyncTables.synced {
                    applied += try Self.apply(type, page.changes[type.databaseTableName], tracked: true, db)
                }
                try AccountData.purgeLeftGroups(db, keeping: page.groupIds)
                try LocalState.write(db, .syncCursor, page.cursor)
                return applied
            }
            if !page.hasMore { break }
        }
        return pulled
    }

    private static func apply<T: PersistableRecord & SyncRow & Decodable>(
        _ type: T.Type, _ json: Any?, tracked: Bool, _ db: Database
    ) throws -> Int {
        try RowMerge.apply(RowCoding.decode(T.self, json, table: T.databaseTableName), tracked: tracked, db)
    }
}

private struct PushResult: Decodable {
    let rejected: [String: [Id]]
}

/// One page of `GET /v1/sync/pull`. Rows stay untyped JSON until their table's
/// record type decodes them; the tree is immutable, so it may cross into the write.
private struct PullPage: @unchecked Sendable {
    let cursor: String
    let hasMore: Bool
    let groupIds: [Id]
    let changes: [String: Any]

    init(_ data: Data) throws {
        guard let object = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let cursor = object["cursor"] as? String
        else { throw APIError.http(status: 200, message: "Malformed pull response", code: nil, fields: [:]) }
        self.cursor = cursor
        self.hasMore = object["hasMore"] as? Bool ?? false
        self.groupIds = object["groupIds"] as? [Id] ?? []
        self.changes = object["changes"] as? [String: Any] ?? [:]
    }
}
