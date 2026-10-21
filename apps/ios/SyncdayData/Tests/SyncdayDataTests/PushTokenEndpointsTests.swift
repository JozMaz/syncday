import Foundation
import Testing
@testable import SyncdayData

struct PushTokenEndpointsTests {
    @Test func sendsTheDeviceTokenAsHexOncePerAccount() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        try await push.save(deviceToken: Data([0x0a, 0xff, 0x10]), accountId: "u1")
        try await push.save(deviceToken: Data([0x0a, 0xff, 0x10]), accountId: "u1")

        #expect(server.requests.count == 1)
        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PUT /v1/me/push-token")
        #expect(request.body?["token"] as? String == "0aff10")
        #expect(request.body?["platform"] as? String == "ios")
        #expect(push.registered == "u1:0aff10")
    }

    @Test func knowsTheTokenOnlyForTheAccountItWasRegisteredTo() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        try await push.save(token: "0aff10", accountId: "u1")
        #expect(push.token(for: "u1") == "0aff10")
        #expect(push.token(for: "u2") == nil)
    }

    @Test func anotherAccountAlwaysRegistersTheSameToken() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        try await push.save(token: "0aff10", accountId: "u1")
        try await push.save(token: "0aff10", accountId: "u2")

        #expect(server.requests.map(\.path) == ["/v1/me/push-token", "/v1/me/push-token"])
        #expect(push.registered == "u2:0aff10")
    }

    @Test func aRegistrationFromBeforeAccountsWereRecordedIsSentAgain() async throws {
        let server = StubServer { _ in (204, nil) }
        let storage = MemoryKeyValueStore()
        storage.set("0aff10", forKey: PushTokenEndpoints.key)
        try await PushTokenEndpoints(api: server.api(), storage: storage).save(token: "0aff10", accountId: "u1")
        #expect(server.requests.count == 1)
    }

    @Test func aRefusedTokenIsNotRememberedAsRegistered() async throws {
        let server = StubServer { _ in (400, ["error": "Invalid push token"]) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        await #expect(throws: APIError.self) { try await push.save(token: "0aff10", accountId: "u1") }
        #expect(push.registered == nil)
    }

    @Test func forgetDeletesTheRegisteredToken() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        await push.forget()
        #expect(server.requests.isEmpty)

        try await push.save(token: "0aff10", accountId: "u1")
        await push.forget()
        let request = try #require(server.requests.last)
        #expect("\(request.method) \(request.path)" == "DELETE /v1/me/push-token")
        #expect(request.body?["token"] as? String == "0aff10")
        #expect(push.registered == nil)
    }

    @Test func forgettingLocallyTellsTheServerNothingButRegistersAgainNextTime() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        try await push.save(token: "0aff10", accountId: "u1")
        push.forgetLocally()
        #expect(push.registered == nil)
        #expect(server.requests.count == 1)

        try await push.save(token: "0aff10", accountId: "u1")
        #expect(server.requests.count == 2)
    }
}
