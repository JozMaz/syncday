import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

private struct Harness {
    let database = try! AppDatabase.inMemory()
    let tokens = MemoryTokenStore()
    let storage = MemoryKeyValueStore()
    let server: StubServer
    let api: APIClient

    init(_ handler: @escaping StubServer.Handler) {
        server = StubServer(handler)
        api = server.api(tokens: tokens)
    }

    var accounts: AccountStore { AccountStore(storage) }

    var auth: AuthService {
        AuthService(
            database: database, api: api, syncEngine: SyncEngine(database: database, api: api), accounts: accounts,
            device: DeviceIdentity(storage), pushTokens: PushTokenEndpoints(api: api, storage: storage)
        )
    }

    func activityIds() throws -> [String] {
        try database.reader.read { try String.fetchAll($0, sql: "SELECT id FROM activities ORDER BY id") }
    }
}

struct AuthServiceTests {
    @Test func loginNormalisesTheEmailAndSendsTheDeviceId() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session()) }
        let account = try await harness.auth.login(email: "  Eva@Example.COM ", password: "secret123")

        let request = try #require(harness.server.requests.first)
        #expect(request.method == "POST")
        #expect(request.path == "/v1/auth/login")
        #expect(request.authorization == nil)
        #expect(request.body?["email"] as? String == "eva@example.com")
        #expect(request.body?["password"] as? String == "secret123")
        let deviceId = try #require(request.body?["deviceId"] as? String)
        #expect(timestampOf(deviceId) != nil)
        #expect(account.id == "u1")
        #expect(account.color == .teal)
    }

    @Test func theDeviceIdIsStableAcrossSignIns() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session()) }
        _ = try await harness.auth.register(email: "eva@example.com", password: "secret123")
        _ = try await harness.auth.signInWithGoogle(idToken: "g-token")
        let ids = harness.server.requests.compactMap { $0.body?["deviceId"] as? String }
        #expect(ids.count == 2)
        #expect(Set(ids).count == 1)
        #expect(harness.server.requests.map(\.path) == ["/v1/auth/register", "/v1/auth/google"])
        #expect(harness.server.requests.last?.body?["idToken"] as? String == "g-token")
    }

    @Test func appleForwardsTheNameOnlyWhenGiven() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session()) }
        _ = try await harness.auth.signInWithApple(identityToken: "apple-jwt", firstName: "Eva", lastName: nil)
        let body = try #require(harness.server.requests.first?.body)
        #expect(harness.server.requests.first?.path == "/v1/auth/apple")
        #expect(body["identityToken"] as? String == "apple-jwt")
        #expect(body["firstName"] as? String == "Eva")
        #expect(body.keys.contains("lastName") == false)
    }

    @Test func establishStoresTheSessionAndAdoptsTheDatabase() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session(userId: "u2")) }
        try await harness.database.writer.write { db in
            try AccountData.adopt(db, userId: "u1")
            try LocalState.write(db, .syncCursor, "c9")
            try activity(id: "theirs").insert(db)
        }
        _ = try await harness.auth.login(email: "b@example.com", password: "secret123")

        #expect(harness.tokens.read() == Tokens(accessToken: "a-u2", refreshToken: "r-u2"))
        #expect(harness.accounts.read()?.id == "u2")
        #expect(try harness.activityIds().isEmpty)
        let (owner, cursor) = try await harness.database.reader.read { db in
            (try AccountData.owner(db), try LocalState.read(db, .syncCursor))
        }
        #expect(owner == "u2")
        #expect(cursor == nil)
    }

    @Test func signingBackInToTheSameAccountKeepsItsRows() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session(userId: "u1")) }
        try await harness.database.writer.write { db in
            try AccountData.adopt(db, userId: "u1")
            try activity(id: "mine").insert(db)
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        #expect(try harness.activityIds() == ["mine"])
    }

    @Test func aRefusedSignInChangesNothing() async throws {
        let harness = Harness { _ in (401, ["error": "Incorrect email or password"]) }
        await #expect(throws: APIError.http(status: 401, message: "Incorrect email or password", code: nil, fields: [:])) {
            try await harness.auth.login(email: "eva@example.com", password: "wrong")
        }
        #expect(harness.tokens.read() == nil)
        #expect(harness.accounts.read() == nil)
    }

    @Test func registrationSurfacesFieldErrors() async throws {
        let harness = Harness { _ in (400, ["error": "Some details need fixing", "fields": ["password": "Too short"]]) }
        do {
            _ = try await harness.auth.register(email: "eva@example.com", password: "x")
            Issue.record("expected a refusal")
        } catch let error as APIError {
            #expect(error.fields == ["password": "Too short"])
        }
    }

    @Test func signOutForgetsThePushTokenRevokesTheRefreshTokenAndKeepsTheDatabase() async throws {
        let harness = Harness { request in
            request.path.hasPrefix("/v1/auth/login") ? (200, EndpointFixtures.session()) : (204, nil)
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        try await PushTokenEndpoints(api: harness.api, storage: harness.storage).save(token: "abc123")

        await harness.auth.signOut()

        let calls = harness.server.requests.dropFirst(2)
        #expect(calls.map { "\($0.method) \($0.path)" } == ["DELETE /v1/me/push-token", "POST /v1/auth/logout"])
        #expect(calls.first?.body?["token"] as? String == "abc123")
        #expect(calls.first?.authorization == "Bearer a-u1")
        #expect(calls.last?.body?["refreshToken"] as? String == "r-u1")
        #expect(harness.tokens.read() == nil)
        #expect(harness.accounts.read() == nil)
        #expect(PushTokenEndpoints(api: harness.api, storage: harness.storage).registered == nil)
        #expect(try harness.activityIds() == ["mine"])
        #expect(try await harness.database.reader.read(AccountData.owner) == "u1")
    }

    @Test func deletingTheAccountAsksTheServerThenLeavesNothingBehind() async throws {
        let harness = Harness { request in
            request.path.hasPrefix("/v1/auth/login") ? (200, EndpointFixtures.session()) : (204, nil)
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }

        try await harness.auth.deleteAccount()

        #expect(harness.server.requests.last.map { "\($0.method) \($0.path)" } == "DELETE /v1/me")
        #expect(harness.tokens.read() == nil)
        #expect(harness.accounts.read() == nil)
        #expect(try harness.activityIds().isEmpty)
        #expect(try await harness.database.reader.read(AccountData.owner) == nil)
    }

    @Test func aRefusedDeletionKeepsTheAccountHere() async throws {
        let harness = Harness { request in
            switch (request.method, request.path) {
            case ("POST", "/v1/auth/login"): (200, EndpointFixtures.session())
            case ("DELETE", "/v1/me"): (500, ["error": "boom"])
            default: (204, nil)
            }
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }

        await #expect(throws: (any Error).self) { try await harness.auth.deleteAccount() }

        #expect(harness.accounts.read() != nil)
        #expect(try harness.activityIds() == ["mine"])
    }

    @Test func aFailedLogoutStillEndsTheSession() async throws {
        let harness = Harness { request in
            switch (request.method, request.path) {
            case ("POST", "/v1/auth/login"): (200, EndpointFixtures.session())
            case ("PUT", _): (204, nil)
            default: (500, ["error": "boom"])
            }
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await PushTokenEndpoints(api: harness.api, storage: harness.storage).save(token: "abc123")
        await harness.auth.signOut()
        #expect(harness.server.requests.last?.path == "/v1/auth/logout")
        #expect(harness.tokens.read() == nil)
        #expect(harness.accounts.read() == nil)
    }

    @Test func signOutWhileOfflineStillEndsTheSession() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "a", refreshToken: "r"))
        let storage = MemoryKeyValueStore()
        let database = try AppDatabase.inMemory()
        let api = APIClient(
            baseURL: URL(string: "https://stub.test")!, session: StubServer { _ in (200, nil) }.sessionWithoutKey, tokens: tokens
        )
        AccountStore(storage).write(Account(id: "u1", color: .teal))
        storage.set("abc", forKey: PushTokenEndpoints.key)
        let auth = AuthService(
            database: database, api: api, syncEngine: SyncEngine(database: database, api: api), accounts: AccountStore(storage),
            device: DeviceIdentity(storage), pushTokens: PushTokenEndpoints(api: api, storage: storage)
        )
        await auth.signOut()
        #expect(tokens.read() == nil)
        #expect(AccountStore(storage).read() == nil)
        #expect(storage.data(forKey: PushTokenEndpoints.key) == nil)
    }
}
