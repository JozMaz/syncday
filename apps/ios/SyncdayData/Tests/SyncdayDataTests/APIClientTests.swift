import Foundation
import Synchronization
import Testing
@testable import SyncdayData

private struct Me: Decodable, Equatable {
    let id: String
}

struct APIClientTests {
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
