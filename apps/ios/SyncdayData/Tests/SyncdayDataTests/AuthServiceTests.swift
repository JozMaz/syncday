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
    var pushTokens: PushTokenEndpoints { PushTokenEndpoints(api: api, storage: storage) }

    var auth: AuthService {
        AuthService(
            database: database, api: api, syncEngine: SyncEngine(database: database, api: api), storage: storage,
            pushTokens: pushTokens
        )
    }

    @MainActor
    func session() -> Session {
        Session(accounts: accounts, endpoints: AccountEndpoints(api: api), auth: auth)
    }

    func activityIds() throws -> [String] {
        try database.reader.read { try String.fetchAll($0, sql: "SELECT id FROM activities ORDER BY id") }
    }

    func owner() async throws -> Id? {
        try await database.reader.read(AccountData.owner)
    }

    /// The small values kept beside the account, all of which must go with it.
    func leaveTracesBehind() {
        let focus = RunningFocus(
            state: FocusState.start(.default, now: .now), title: "Write", symbol: "pencil", color: .coral
        )
        RunningFocusStore(storage).write(focus)
        PlanCache(storage).write(.pro)
        PendingPaywall(storage).request()
        AppleUserStore(storage).write("apple-user")
    }

    func expectNoTracesLeft() async throws {
        #expect(tokens.read() == nil)
        #expect(accounts.read() == nil)
        #expect(pushTokens.registered == nil)
        #expect(RunningFocusStore(storage).read() == nil)
        #expect(PlanCache(storage).read() == nil)
        #expect(!PendingPaywall(storage).take())
        #expect(AppleUserStore(storage).read() == nil)
        #expect(try activityIds().isEmpty)
        #expect(try await owner() == nil)
    }
}

private func signedInServer(_ request: StubServer.Request) -> (status: Int, body: Any?) {
    switch request.path {
    case "/v1/auth/login": (200, EndpointFixtures.session())
    case "/v1/sync/pull": (200, ["cursor": "c1", "hasMore": false, "groupIds": [String](), "changes": [String: Any]()])
    case "/v1/sync/push": (200, ["rejected": [String: Any]()])
    default: (204, nil)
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

    @Test func appleSendsTheRawNonceAndCodeAndForwardsTheNameOnlyWhenGiven() async throws {
        let harness = Harness { _ in (200, EndpointFixtures.session()) }
        _ = try await harness.auth.signInWithApple(AppleSignIn(
            identityToken: "apple-jwt", nonce: "raw-nonce", authorizationCode: "apple-code", user: "apple-user", firstName: "Eva"
        ))
        let body = try #require(harness.server.requests.first?.body)
        #expect(harness.server.requests.first?.path == "/v1/auth/apple")
        #expect(body["identityToken"] as? String == "apple-jwt")
        #expect(body["nonce"] as? String == "raw-nonce")
        #expect(body["authorizationCode"] as? String == "apple-code")
        #expect(body["firstName"] as? String == "Eva")
        #expect(body.keys.contains("lastName") == false)
        #expect(body.keys.contains("user") == false)
        #expect(AppleUserStore(harness.storage).read() == "apple-user")
    }

    @Test func aRefusedAppleSignInRemembersNoAppleUser() async throws {
        let harness = Harness { _ in (401, ["error": "Invalid Apple token"]) }
        await #expect(throws: APIError.self) {
            try await harness.auth.signInWithApple(AppleSignIn(
                identityToken: "apple-jwt", nonce: "raw-nonce", authorizationCode: nil, user: "apple-user"
            ))
        }
        #expect(AppleUserStore(harness.storage).read() == nil)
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

    @Test func signOutSendsPendingEditsFirstThenLeavesNothingBehind() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        try await harness.pushTokens.save(token: "abc123", accountId: "u1")
        harness.leaveTracesBehind()

        await harness.auth.signOut()

        let calls = Array(harness.server.requests.dropFirst(2))
        let push = try #require(calls.first { $0.path == "/v1/sync/push" })
        let sent = (push.body?["changes"] as? [String: [[String: Any]]])?["activities"]?.compactMap { $0["id"] as? String }
        #expect(sent?.contains("mine") == true)
        let (forget, logout) = (calls[calls.count - 2], calls[calls.count - 1])
        #expect("\(forget.method) \(forget.path)" == "DELETE /v1/me/push-token")
        #expect(forget.body?["token"] as? String == "abc123")
        #expect(forget.authorization == "Bearer a-u1")
        #expect("\(logout.method) \(logout.path)" == "POST /v1/auth/logout")
        #expect(logout.body?["refreshToken"] as? String == "r-u1")
        try await harness.expectNoTracesLeft()
    }

    @Test func deletingTheAccountSendsTheProofThenLeavesNothingBehind() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        harness.leaveTracesBehind()

        try await harness.auth.deleteAccount(.password("secret123"))

        let request = try #require(harness.server.requests.last)
        #expect("\(request.method) \(request.path)" == "DELETE /v1/me")
        #expect(request.body?.keys.sorted() == ["password"])
        #expect(request.body?["password"] as? String == "secret123")
        try await harness.expectNoTracesLeft()
    }

    @Test func anAppleAccountProvesItWithAFreshCode() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.auth.deleteAccount(.apple(authorizationCode: "apple-code"))
        #expect(harness.server.requests.last?.body?.keys.sorted() == ["appleAuthorizationCode"])
        #expect(harness.server.requests.last?.body?["appleAuthorizationCode"] as? String == "apple-code")
    }

    @Test func aRefusedDeletionKeepsTheAccountAndItsPushRegistrationHere() async throws {
        let harness = Harness { request in
            switch (request.method, request.path) {
            case ("POST", "/v1/auth/login"): (200, EndpointFixtures.session())
            case ("DELETE", "/v1/me"): (403, ["error": "Incorrect password"])
            default: (204, nil)
            }
        }
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        try await harness.pushTokens.save(token: "abc123", accountId: "u1")

        await #expect(throws: APIError.http(status: 403, message: "Incorrect password", code: nil, fields: [:])) {
            try await harness.auth.deleteAccount(.password("wrong"))
        }

        #expect(harness.accounts.read() != nil)
        #expect(harness.tokens.read() != nil)
        #expect(harness.pushTokens.registered == "u1:abc123")
        #expect(try harness.activityIds() == ["mine"])
        #expect(!harness.server.requests.contains { $0.method == "DELETE" && $0.path == "/v1/me/push-token" })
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
        try await harness.pushTokens.save(token: "abc123", accountId: "u1")
        await harness.auth.signOut()
        #expect(harness.server.requests.last?.path == "/v1/auth/logout")
        try await harness.expectNoTracesLeft()
    }

    @Test func signOutWhileOfflineStillEndsTheSession() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "a", refreshToken: "r"))
        let storage = MemoryKeyValueStore()
        let database = try AppDatabase.inMemory()
        let api = APIClient(
            baseURL: URL(string: "https://stub.test")!, session: StubServer { _ in (200, nil) }.sessionWithoutKey, tokens: tokens
        )
        AccountStore(storage).write(Account(id: "u1", color: .teal))
        storage.set("u1:abc", forKey: PushTokenEndpoints.key)
        let auth = AuthService(
            database: database, api: api, syncEngine: SyncEngine(database: database, api: api), storage: storage,
            pushTokens: PushTokenEndpoints(api: api, storage: storage)
        )
        await auth.signOut()
        #expect(tokens.read() == nil)
        #expect(AccountStore(storage).read() == nil)
        #expect(storage.data(forKey: PushTokenEndpoints.key) == nil)
    }
}

@MainActor
struct SessionEndTests {
    @Test func aSessionTheServerEndedLeavesNothingBehind() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        try await harness.pushTokens.save(token: "abc123", accountId: "u1")
        harness.leaveTracesBehind()
        let session = harness.session()
        harness.tokens.clear()

        await session.sessionEnded()

        #expect(session.account == nil)
        try await harness.expectNoTracesLeft()
    }

    @Test func aSessionThatIsStillThereIsNotEnded() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        let session = harness.session()

        await session.sessionEnded()

        #expect(session.account?.id == "u1")
        #expect(harness.tokens.read() != nil)
    }

    @Test func aLaunchWithAnAccountButNoTokensSignsOut() async throws {
        let harness = Harness(signedInServer)
        harness.accounts.write(Account(id: "u1", color: .teal))
        try await harness.database.writer.write { try AccountData.adopt($0, userId: "u1") }
        let session = harness.session()

        await session.reconcile()

        #expect(session.account == nil)
        try await harness.expectNoTracesLeft()
    }

    @Test func aLaunchWithTokensButNoAccountDropsTheTokens() async throws {
        let harness = Harness(signedInServer)
        harness.tokens.write(Tokens(accessToken: "a", refreshToken: "r"))

        await harness.session().reconcile()

        #expect(harness.tokens.read() == nil)
    }

    @Test func aLaunchWithBothKeepsTheSession() async throws {
        let harness = Harness(signedInServer)
        _ = try await harness.auth.login(email: "eva@example.com", password: "secret123")
        try await harness.database.writer.write { try activity(id: "mine").insert($0) }
        let session = harness.session()

        await session.reconcile()

        #expect(session.account?.id == "u1")
        #expect(try harness.activityIds() == ["mine"])
    }
}

