import SyncdayCore
import Foundation
import Testing
@testable import SyncdayData

private func encoded(_ patch: some Encodable) throws -> [String: Any] {
    try JSONSerialization.jsonObject(with: JSONEncoder().encode(patch)) as! [String: Any]
}

struct AccountEndpointsTests {
    @Test func fetchesTheAccount() async throws {
        let server = StubServer { _ in (200, EndpointFixtures.account()) }
        let account = try await AccountEndpoints(api: server.api()).me()
        #expect(server.requests.first.map { "\($0.method) \($0.path)" } == "GET /v1/me")
        #expect(server.requests.first?.authorization == "Bearer a1")
        #expect(account == Account(id: "u1", email: "eva@example.com", firstName: "Eva", color: .teal, emailVerified: true))
    }

    @Test func anEmptyPatchSendsNothing() throws {
        #expect(try encoded(ProfilePatch()).isEmpty)
    }

    @Test func aPatchTellsLeavingFromClearing() throws {
        let body = try encoded(ProfilePatch(firstName: .set("Eva"), lastName: .clear, color: .rose, accountType: .family, onboarded: true))
        #expect(body["firstName"] as? String == "Eva")
        #expect(body["lastName"] is NSNull)
        #expect(body["color"] as? String == "rose")
        #expect(body["accountType"] as? String == "family")
        #expect(body["onboarded"] as? Bool == true)
        #expect(try encoded(ProfilePatch(lastName: .clear)).keys.sorted() == ["lastName"])
    }

    @Test func updatesTheProfile() async throws {
        let server = StubServer { _ in (200, EndpointFixtures.account()) }
        _ = try await AccountEndpoints(api: server.api()).updateProfile(ProfilePatch(firstName: .clear))
        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PATCH /v1/me")
        #expect(request.body?.keys.sorted() == ["firstName"])
        #expect(request.body?["firstName"] is NSNull)
    }

    @Test func uploadsTheAvatarAsBase64() async throws {
        var account = EndpointFixtures.account()
        account["avatarUrl"] = "/v1/avatars/abc"
        let server = StubServer { [account] _ in (200, account) }
        let updated = try await AccountEndpoints(api: server.api()).uploadAvatar(Data([1, 2, 3]), mimeType: "image/jpeg")
        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PUT /v1/me/avatar")
        #expect(request.body?["data"] as? String == "AQID")
        #expect(request.body?["mimeType"] as? String == "image/jpeg")
        #expect(updated.avatarUrl == "/v1/avatars/abc")
        #expect(avatarURL(updated.avatarUrl, base: URL(string: "https://api.test")!)?.absoluteString == "https://api.test/v1/avatars/abc")
        #expect(avatarURL("https://lh3.example/p.jpg")?.absoluteString == "https://lh3.example/p.jpg")
    }

    @Test func emailVerification() async throws {
        let server = StubServer { request in
            request.path == "/v1/auth/verify/send" ? (200, ["sent": true]) : (200, EndpointFixtures.account())
        }
        let endpoints = AccountEndpoints(api: server.api())
        #expect(try await endpoints.resendVerification())
        let account = try await endpoints.verifyEmail(token: "tok12345")

        let (send, verify) = (server.requests[0], server.requests[1])
        #expect("\(send.method) \(send.path)" == "POST /v1/auth/verify/send")
        #expect(send.authorization == "Bearer a1")
        #expect("\(verify.method) \(verify.path)" == "POST /v1/auth/verify")
        #expect(verify.authorization == "Bearer a1")
        #expect(verify.body?["token"] as? String == "tok12345")
        #expect(account.emailVerified)
    }

    @Test func changingTheAddressSendsItWithTheProofAndConfirmsByToken() async throws {
        let server = StubServer { request in
            request.path == "/v1/auth/email/change" ? (200, ["sent": true]) : (200, EndpointFixtures.account())
        }
        let endpoints = AccountEndpoints(api: server.api())
        #expect(try await endpoints.requestEmailChange(to: " New@Example.com ", proof: .password("secret123")))
        _ = try await endpoints.requestEmailChange(to: "new@example.com", proof: .apple(authorizationCode: "code"))
        _ = try await endpoints.confirmEmailChange(token: "tok12345")

        let (withPassword, withApple, confirm) = (server.requests[0], server.requests[1], server.requests[2])
        #expect("\(withPassword.method) \(withPassword.path)" == "POST /v1/auth/email/change")
        #expect(withPassword.body?["email"] as? String == "new@example.com")
        #expect(withPassword.body?["password"] as? String == "secret123")
        #expect(withApple.body?["appleAuthorizationCode"] as? String == "code")
        #expect(withApple.body?["password"] == nil)
        #expect("\(confirm.method) \(confirm.path)" == "POST /v1/auth/email/confirm")
        #expect(confirm.body?["token"] as? String == "tok12345")
    }

    @Test func verifyingNeedsTheAccountItConfirms() async throws {
        let server = StubServer { _ in (200, EndpointFixtures.account()) }
        await #expect(throws: APIError.signedOut) {
            try await AccountEndpoints(api: server.api(tokens: MemoryTokenStore())).verifyEmail(token: "tok12345")
        }
        #expect(server.requests.isEmpty)
    }

    @Test func readsHowTheAccountProvesItIsTheOwner() async throws {
        var json = EndpointFixtures.account()
        json["hasPassword"] = false
        json["signsInWithApple"] = true
        let server = StubServer { [json] _ in (200, json) }
        let account = try await AccountEndpoints(api: server.api()).me()
        #expect(account.hasPassword == false)
        #expect(account.signsInWithApple == true)
    }

    @Test func forgotAndResetPassword() async throws {
        let server = StubServer { _ in (204, nil) }
        let endpoints = AccountEndpoints(api: server.api(tokens: MemoryTokenStore()))
        try await endpoints.forgotPassword(email: " Eva@Example.com")
        try await endpoints.resetPassword(token: "tok12345", password: "newpass123")

        let (forgot, reset) = (server.requests[0], server.requests[1])
        #expect("\(forgot.method) \(forgot.path)" == "POST /v1/auth/password/forgot")
        #expect(forgot.body?["email"] as? String == "eva@example.com")
        #expect("\(reset.method) \(reset.path)" == "POST /v1/auth/password/reset")
        #expect(reset.body?["token"] as? String == "tok12345")
        #expect(reset.body?["password"] as? String == "newpass123")
    }

    @Test func aWeakNewPasswordReportsItsField() async throws {
        let server = StubServer { _ in (400, ["error": "That password will not do", "fields": ["password": "Too short"]]) }
        do {
            try await AccountEndpoints(api: server.api()).resetPassword(token: "tok12345", password: "x")
            Issue.record("expected a refusal")
        } catch let error as APIError {
            #expect(error.status == 400)
            #expect(error.fields["password"] == "Too short")
        }
    }

    @Test func theStoreRoundTripsAndClears() {
        let store = AccountStore(MemoryKeyValueStore())
        #expect(store.read() == nil)
        let account = Account(id: "u1", email: nil, color: .amber, plan: .pro, accountType: .business)
        store.write(account)
        #expect(store.read() == account)
        store.clear()
        #expect(store.read() == nil)
    }

    @Test func theDeviceIdIsMadeOnce() {
        let storage = MemoryKeyValueStore()
        let first = DeviceIdentity(storage).id()
        #expect(DeviceIdentity(storage).id() == first)
        #expect(first.count == 36)
        #expect(DeviceIdentity(MemoryKeyValueStore()).id() != first)
    }
}
