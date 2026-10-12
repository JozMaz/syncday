import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

private func page(cursor: String = "c1", hasMore: Bool = false, groupIds: [String] = [], changes: [String: Any] = [:]) -> [String: Any] {
    ["cursor": cursor, "hasMore": hasMore, "groupIds": groupIds, "changes": changes]
}

private func json(_ value: some Encodable) -> Any {
    try! JSONSerialization.jsonObject(with: JSONEncoder().encode(value))
}

private func signedIn(_ userId: Id = "u1", cursor: String? = "c0") throws -> AppDatabase {
    let database = try AppDatabase.inMemory()
    try database.writer.write { db in
        try AccountData.adopt(db, userId: userId)
        try LocalState.write(db, .syncCursor, cursor)
    }
    return database
}

private func status(_ database: AppDatabase, _ table: String, _ id: Id) throws -> String? {
    try database.reader.read { try String.fetchOne($0, sql: "SELECT syncStatus FROM \(table) WHERE id = ?", arguments: [id]) }
}

struct SyncEngineTests {
    @Test func pushesPendingRowsThenMarksThemSynced() async throws {
        let database = try signedIn()
        try await database.writer.write { try rule().insert($0) }
        let server = StubServer { request in
            request.path == "/v1/sync/push" ? (200, ["cursor": "x", "applied": [:], "rejected": [:]]) : (200, page())
        }
        let outcome = await SyncEngine(database: database, api: server.api()).sync()

        #expect(outcome == .synced(pushed: 1, pulled: 0, rejected: 0))
        let push = try #require(server.requests.first { $0.path == "/v1/sync/push" })
        let changes = (push.json as? [String: Any])?["changes"] as? [String: [[String: Any]]]
        let sent = try #require(changes?["scheduleRules"]?.first)
        #expect(sent["id"] as? String == "r1")
        #expect(sent["untilDate"] is NSNull)
        #expect(sent["syncStatus"] == nil)
        #expect(push.authorization == "Bearer a1")
        #expect(try status(database, "scheduleRules", "r1") == "synced")
    }

    @Test func keepsARowPendingWhenItWasEditedDuringThePush() async throws {
        let database = try signedIn()
        try await database.writer.write { try rule().insert($0) }
        let server = StubServer { request in
            if request.path == "/v1/sync/push" {
                try! database.writer.write { db in
                    try db.execute(sql: "UPDATE scheduleRules SET updatedAt = '2026-09-09T00:00:00.000Z' WHERE id = 'r1'")
                }
                return (200, ["rejected": [:]])
            }
            return (200, page())
        }
        _ = await SyncEngine(database: database, api: server.api()).sync()
        #expect(try status(database, "scheduleRules", "r1") == "pending")
    }

    @Test func dropsARefusedRowAndPullsFromTheStart() async throws {
        let database = try signedIn(cursor: "c5")
        try await database.writer.write { try rule(groupId: "g1").insert($0) }
        let server = StubServer { request in
            request.path == "/v1/sync/push" ? (200, ["rejected": ["scheduleRules": ["r1"]]]) : (200, page(groupIds: ["g1"]))
        }
        let outcome = await SyncEngine(database: database, api: server.api()).sync()

        #expect(outcome == .synced(pushed: 0, pulled: 0, rejected: 1))
        #expect(try await database.reader.read { try ScheduleRule.fetchCount($0) } == 0)
        let pull = try #require(server.requests.last)
        #expect(pull.path == "/v1/sync/pull")
        #expect(pull.query["since"] == nil)
    }

    @Test func pullAppliesNewerRowsAndSkipsOlderOrEqualOnes() async throws {
        let database = try signedIn()
        try await database.writer.write { db in
            try activity(id: "older", name: "Old", updatedAt: "2026-09-01T00:00:00.000Z").insert(db)
            try activity(id: "newer", name: "Mine", updatedAt: "2026-09-05T00:00:00.000Z").insert(db)
            try db.execute(sql: "UPDATE activities SET syncStatus = 'synced'")
        }
        let incoming = [
            json(activity(id: "older", name: "Server", updatedAt: "2026-09-03T00:00:00.000Z")),
            json(activity(id: "newer", name: "Stale", updatedAt: "2026-09-04T00:00:00.000Z")),
            json(activity(id: "fresh", name: "New", updatedAt: "2026-09-04T00:00:00.000Z")),
        ]
        let server = StubServer { request in
            request.path == "/v1/sync/push" ? (200, ["rejected": [:]]) : (200, page(changes: ["activities": incoming]))
        }
        let outcome = await SyncEngine(database: database, api: server.api()).sync()

        #expect(outcome == .synced(pushed: 0, pulled: 2, rejected: 0))
        let names = try await database.reader.read {
            try Dictionary(uniqueKeysWithValues: Activity.fetchAll($0).map { ($0.id, $0.name) })
        }
        #expect(names == ["older": "Server", "newer": "Mine", "fresh": "New"])
        #expect(try status(database, "activities", "fresh") == "synced")
    }

    @Test func skipsAPulledRowItCannotReadAndKeepsTheRest() async throws {
        let database = try signedIn()
        var unreadable = json(activity(id: "odd", name: "Odd")) as! [String: Any]
        unreadable["color"] = "chartreuse"
        let incoming: [Any] = [json(activity(id: "good", name: "Good")), unreadable, "not a row"]
        let server = StubServer { request in
            request.path == "/v1/sync/push"
                ? (200, ["rejected": [:]])
                : (200, page(cursor: "c1", changes: ["activities": incoming, "habits": "not a list"]))
        }
        let outcome = await SyncEngine(database: database, api: server.api()).sync()

        #expect(outcome == .synced(pushed: 0, pulled: 1, rejected: 0))
        #expect(try await database.reader.read { try String.fetchAll($0, sql: "SELECT id FROM activities") } == ["good"])
        #expect(try await database.reader.read { try LocalState.read($0, .syncCursor) } == "c1")
    }

    @Test func ignoresRefusalsForTablesItDoesNotSyncOrRowsItDidNotSend() async throws {
        let database = try signedIn()
        try await database.writer.write { db in
            try rule().insert(db)
            try activity().insert(db)
            try db.execute(sql: "UPDATE activities SET syncStatus = 'synced'")
        }
        let server = StubServer { request in
            request.path == "/v1/sync/push"
                ? (200, ["rejected": ["localState": ["syncCursor"], "scheduleRules; DROP TABLE activities": ["r1"], "activities": ["a1"]]])
                : (200, page(cursor: "c1"))
        }
        let outcome = await SyncEngine(database: database, api: server.api()).sync()

        #expect(outcome == .synced(pushed: 1, pulled: 0, rejected: 0))
        #expect(try status(database, "scheduleRules", "r1") == "synced")
        #expect(try await database.reader.read { try Activity.fetchCount($0) } == 1)
        #expect(try await database.reader.read { try LocalState.read($0, .syncCursor) } == "c1")
    }

    @Test func followsPagesAndStoresTheLastCursor() async throws {
        let database = try signedIn(cursor: "c0")
        let server = StubServer { request in
            switch request.query["since"] {
            case "c0": (200, page(cursor: "c1", hasMore: true))
            default: (200, page(cursor: "c2"))
            }
        }
        _ = await SyncEngine(database: database, api: server.api()).sync()
        #expect(server.requests.filter { $0.path == "/v1/sync/pull" }.count == 2)
        #expect(try await database.reader.read { try LocalState.read($0, .syncCursor) } == "c2")
    }

    @Test func firstRoundPullsBeforeSeedingSoAReturningAccountKeepsItsOwnData() async throws {
        let database = try signedIn(cursor: nil)
        let theirs = json(activity(id: "theirs", name: "Climbing"))
        let server = StubServer { request in
            request.path == "/v1/sync/push" ? (200, ["rejected": [:]]) : (200, page(changes: ["activities": [theirs]]))
        }
        _ = await SyncEngine(database: database, api: server.api()).sync()

        let ids = try await database.reader.read { try String.fetchAll($0, sql: "SELECT id FROM activities") }
        #expect(ids == ["theirs"])
        #expect(try await database.reader.read { try SettingsRecord.fetchOne($0, key: "u1") } != nil)
        #expect(server.requests.first?.path == "/v1/sync/pull")
    }

    @Test func mirrorsGroupsAndProfilesWithoutTrackingThem() async throws {
        let database = try signedIn()
        let group: [String: Any] = [
            "id": "g1", "name": "Club", "ownerId": "u2", "eventPolicy": "editors", "ownerPlan": "pro",
            "workFrom": NSNull(), "workTo": NSNull(), "createdAt": "t", "updatedAt": "t", "deletedAt": NSNull(),
        ]
        let profile: [String: Any] = ["id": "u2", "email": NSNull(), "firstName": "Eva", "lastName": NSNull(),
                                      "avatarUrl": NSNull(), "color": "teal", "updatedAt": "t"]
        let server = StubServer { request in
            request.path == "/v1/sync/push"
                ? (200, ["rejected": [:]])
                : (200, page(groupIds: ["g1"], changes: ["groups": [group], "profiles": [profile]]))
        }
        _ = await SyncEngine(database: database, api: server.api()).sync()
        let (groups, profiles) = try await database.reader.read { db in
            (try ScheduleGroup.fetchAll(db), try Profile.fetchAll(db))
        }
        #expect(groups.map(\.eventPolicy) == [.editors])
        #expect(profiles.first?.firstName == "Eva")
    }

    @Test func reportsOfflineWithoutLosingPendingRows() async throws {
        let database = try signedIn()
        try await database.writer.write { try rule().insert($0) }
        let api = APIClient(
            baseURL: URL(string: "https://stub.test")!, session: StubServer { _ in (200, nil) }.sessionWithoutKey,
            tokens: MemoryTokenStore(Tokens(accessToken: "a", refreshToken: "r"))
        )
        #expect(await SyncEngine(database: database, api: api).sync() == .offline)
        #expect(try status(database, "scheduleRules", "r1") == "pending")
    }

    @Test func skipsWhenSignedOut() async throws {
        let database = try signedIn()
        let server = StubServer { _ in (200, page()) }
        #expect(await SyncEngine(database: database, api: server.api(tokens: MemoryTokenStore())).sync() == .skipped)
        #expect(server.requests.isEmpty)
    }
}

extension StubServer {
    /// A session no stub answers, which fails like a dead connection.
    var sessionWithoutKey: URLSession {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [StubProtocol.self]
        return URLSession(configuration: config)
    }
}
