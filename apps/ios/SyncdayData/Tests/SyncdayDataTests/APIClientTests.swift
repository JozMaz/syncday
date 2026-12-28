import Foundation
import Synchronization
import Testing
@testable import SyncdayData

private struct Me: Decodable, Equatable {
    let id: String
}

struct APIClientTests {
    @Test func everyRequestSaysWhichPhoneAndBuildItComesFrom() async throws {
        let server = StubServer { _ in (200, ["id": "u1"]) }
        _ = try await server.api().send(.get, "/v1/me", as: Me.self)
        let headers = try #require(server.requests.first?.headers)
        #expect(headers["X-Syncday-Platform"] == "ios")
        #expect(headers["X-Syncday-Model"]?.isEmpty == false)
        #expect(headers["X-Syncday-OS"]?.first?.isNumber == true)
    }

    @Test func theDescriptionReadsTheBuildFromTheBundle() {
        let description = ClientDescription(bundle: .main, model: "iPhone14,5")
        #expect(description.headers["X-Syncday-Model"] == "iPhone14,5")
        #expect(description.headers["X-Syncday-Platform"] == "ios")
    }

    @Test func refreshesOnceAndRetriesAfterA401() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "old", refreshToken: "r1"))
        let server = StubServer { request in
            switch (request.path, request.authorization) {
            case ("/v1/auth/refresh", _): (200, ["accessToken": "new", "refreshToken": "r2"])
            case (_, "Bearer new"): (200, ["id": "u1"])
            default: (401, ["error": "Expired"])
            }
        }
        let api = server.api(tokens: tokens)
        async let first = api.send(.get, "/v1/me", as: Me.self)
        async let second = api.send(.get, "/v1/me", as: Me.self)
        #expect(try await [first, second] == [Me(id: "u1"), Me(id: "u1")])
        #expect(server.requests.filter { $0.path == "/v1/auth/refresh" }.count == 1)
        #expect(tokens.read() == Tokens(accessToken: "new", refreshToken: "r2"))
    }

    @Test func endsTheSessionWhenTheRefreshIsRefused() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "old", refreshToken: "r1"))
        let signedOut = Atomic(false)
        let server = StubServer { _ in (401, ["error": "Revoked"]) }
        let api = server.api(tokens: tokens) { signedOut.store(true, ordering: .relaxed) }

        await #expect(throws: APIError.signedOut) { try await api.send(.get, "/v1/me", as: Me.self) }
        #expect(tokens.read() == nil)
        let ended = signedOut.load(ordering: .relaxed)
        #expect(ended)
    }

    @Test func aRefreshThatLandsAfterSignOutIsThrownAway() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "old", refreshToken: "r1"))
        let gate = Gate()
        let server = StubServer { request in
            guard request.path == "/v1/auth/refresh" else { return (401, ["error": "Expired"]) }
            gate.arriveAndWait()
            return (200, ["accessToken": "new", "refreshToken": "r2"])
        }
        let api = server.api(tokens: tokens)
        let call = Task { try await api.send(.get, "/v1/me", as: Me.self) }
        await gate.waitForArrival()
        await api.forgetSession()
        gate.open()

        await #expect(throws: APIError.signedOut) { try await call.value }
        #expect(tokens.read() == nil)
        #expect(server.requests.map(\.path) == ["/v1/me", "/v1/auth/refresh"])
    }

    @Test func aRefreshThatLandsAfterAnotherSignInLeavesItsTokensAlone() async throws {
        let tokens = MemoryTokenStore(Tokens(accessToken: "old", refreshToken: "r1"))
        let signedOut = Atomic(false)
        let gate = Gate()
        let server = StubServer { request in
            guard request.path == "/v1/auth/refresh" else { return (401, ["error": "Expired"]) }
            gate.arriveAndWait()
            return (401, ["error": "Revoked"])
        }
        let api = server.api(tokens: tokens) { signedOut.store(true, ordering: .relaxed) }
        let call = Task { try await api.send(.get, "/v1/me", as: Me.self) }
        await gate.waitForArrival()
        await api.store(Tokens(accessToken: "b1", refreshToken: "rb1"))
        gate.open()

        await #expect(throws: APIError.signedOut) { try await call.value }
        #expect(tokens.read() == Tokens(accessToken: "b1", refreshToken: "rb1"))
        let ended = signedOut.load(ordering: .relaxed)
        #expect(!ended)
    }

    @Test func aRequestWithNoSessionSaysTheSessionIsGone() async throws {
        let signedOut = Atomic(false)
        let server = StubServer { _ in (200, ["id": "u1"]) }
        let api = server.api(tokens: MemoryTokenStore()) { signedOut.store(true, ordering: .relaxed) }

        await #expect(throws: APIError.signedOut) { try await api.send(.get, "/v1/me", as: Me.self) }
        #expect(server.requests.isEmpty)
        let ended = signedOut.load(ordering: .relaxed)
        #expect(ended)
        #expect(api.isSignedOut)
    }

    @Test func aStoreThatCannotBeReadYetIsNotTakenForSignedOut() async throws {
        let signedOut = Atomic(false)
        let api = StubServer { _ in (200, nil) }.api(tokens: LockedTokenStore()) { signedOut.store(true, ordering: .relaxed) }

        await #expect(throws: APIError.signedOut) { try await api.send(.get, "/v1/me", as: Me.self) }
        let ended = signedOut.load(ordering: .relaxed)
        #expect(!ended)
        #expect(!api.isSignedOut)
    }

    @Test func neverAnswersFromACache() async throws {
        #expect(APIClient.uncachedSession().configuration.urlCache == nil)
        #expect(APIClient.uncachedSession().configuration.requestCachePolicy == .reloadIgnoringLocalCacheData)
    }

    @Test func surfacesTheServersMessageAndFields() async throws {
        let server = StubServer { _ in (400, ["error": "Check the form", "fields": ["email": "Taken"]]) }
        await #expect(throws: APIError.http(status: 400, message: "Check the form", code: nil, fields: ["email": "Taken"])) {
            try await server.api().send(.post, "/v1/auth/register", body: ["email": "x"], authenticated: false)
        }
    }

    @Test func hidesServerCrashDetailsAndRecognisesLimits() async throws {
        let crash = StubServer { _ in (500, ["error": "TypeError at line 3"]) }
        await #expect(throws: APIError.http(status: 500, message: nil, code: nil, fields: [:])) {
            try await crash.api().send(.get, "/v1/me", as: Me.self)
        }
        let limit = APIError.http(status: 402, message: "Upgrade", code: "group_limit", fields: [:])
        #expect(limit.limitCode == "group_limit")
    }
}

/// Holds a stubbed answer back until the test has done what it needs meanwhile.
private final class Gate: Sendable {
    private let arrived = DispatchSemaphore(value: 0)
    private let opened = DispatchSemaphore(value: 0)

    func arriveAndWait() {
        arrived.signal()
        opened.wait()
    }

    func waitForArrival() async {
        await withCheckedContinuation { continuation in
            DispatchQueue.global().async { [arrived] in
                arrived.wait()
                continuation.resume()
            }
        }
    }

    func open() {
        opened.signal()
    }
}

/// A Keychain before the first unlock after a restart.
private struct LockedTokenStore: TokenStore {
    func read() -> Tokens? { nil }
    func write(_ tokens: Tokens) {}
    func clear() {}
    var canRead: Bool { false }
}
