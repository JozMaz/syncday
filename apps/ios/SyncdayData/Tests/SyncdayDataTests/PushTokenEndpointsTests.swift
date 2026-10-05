import Foundation
import Testing
@testable import SyncdayData

struct PushTokenEndpointsTests {
    @Test func sendsTheDeviceTokenAsHexOnce() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        try await push.save(deviceToken: Data([0x0a, 0xff, 0x10]))
        try await push.save(deviceToken: Data([0x0a, 0xff, 0x10]))

        #expect(server.requests.count == 1)
        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PUT /v1/me/push-token")
        #expect(request.body?["token"] as? String == "0aff10")
        #expect(request.body?["platform"] as? String == "ios")
        #expect(push.registered == "0aff10")
    }

    @Test func aRefusedTokenIsNotRememberedAsRegistered() async throws {
        let server = StubServer { _ in (400, ["error": "Invalid push token"]) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        await #expect(throws: APIError.self) { try await push.save(token: "0aff10") }
        #expect(push.registered == nil)
    }

    @Test func forgetDeletesTheRegisteredToken() async throws {
        let server = StubServer { _ in (204, nil) }
        let push = PushTokenEndpoints(api: server.api(), storage: MemoryKeyValueStore())
        await push.forget()
        #expect(server.requests.isEmpty)

        try await push.save(token: "0aff10")
        await push.forget()
        let request = try #require(server.requests.last)
        #expect("\(request.method) \(request.path)" == "DELETE /v1/me/push-token")
        #expect(request.body?["token"] as? String == "0aff10")
        #expect(push.registered == nil)
    }
}
