import SyncdayCore
import Foundation
import Testing
@testable import SyncdayData

struct InviteEndpointsTests {
    @Test func listsPendingInvites() async throws {
        let server = StubServer { _ in (200, ["invites": [EndpointFixtures.invite]]) }
        let invites = try await InviteEndpoints(api: server.api()).pending()
        #expect(server.requests.first.map { "\($0.method) \($0.path)" } == "GET /v1/invites/pending")
        #expect(invites.map(\.groupName) == ["Club"])
        #expect(invites.first?.invitedByName == "Ann")
    }

    @Test func acceptsByTokenAndById() async throws {
        var accepted = EndpointFixtures.invite
        accepted["status"] = "accepted"
        let server = StubServer { [accepted] _ in (200, accepted) }
        let invites = InviteEndpoints(api: server.api())
        let byToken = try await invites.accept(token: "tok12345")
        let byId = try await invites.accept(inviteId: "i1")

        #expect(server.requests.map { "\($0.method) \($0.path)" } == ["POST /v1/invites/accept", "POST /v1/invites/i1/accept"])
        #expect(server.requests[0].body?["token"] as? String == "tok12345")
        #expect(server.requests[0].authorization == "Bearer a1")
        #expect(byToken.status == .accepted)
        #expect(byId.groupId == "g1")
    }

    @Test func declines() async throws {
        let server = StubServer { _ in (204, nil) }
        try await InviteEndpoints(api: server.api()).decline(inviteId: "i1")
        #expect(server.requests.first.map { "\($0.method) \($0.path)" } == "POST /v1/invites/i1/decline")
    }

    @Test func anExpiredInviteSaysWhy() async throws {
        let server = StubServer { _ in (409, ["error": "That invitation has expired or was already used"]) }
        await #expect(throws: APIError.http(status: 409, message: "That invitation has expired or was already used", code: nil, fields: [:])) {
            try await InviteEndpoints(api: server.api()).accept(token: "tok12345")
        }
    }
}
