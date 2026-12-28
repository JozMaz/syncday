import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

private func call(_ request: StubServer.Request?) -> String? {
    request.map { "\($0.method) \($0.path)" }
}

struct GroupEndpointsTests {
    let database = try! AppDatabase.inMemory()

    @Test func createMirrorsTheGroupAndMembershipLocally() async throws {
        let server = StubServer { _ in (201, ["group": EndpointFixtures.group, "member": EndpointFixtures.member()]) }
        let group = try await GroupEndpoints(api: server.api(), database: database).create(name: "Club")

        #expect(call(server.requests.first) == "POST /v1/groups")
        #expect(server.requests.first?.body?["name"] as? String == "Club")
        #expect(group.ownerPlan == .pro)
        let (groups, members) = try await database.reader.read { db in
            (try ScheduleGroup.fetchAll(db), try GroupMember.fetchAll(db))
        }
        #expect(groups == [group])
        #expect(members.map(\.role) == [.owner])
    }

    @Test func leavingDropsTheGroupFromTheDeviceStraightAway() async throws {
        let created = StubServer { _ in (201, ["group": EndpointFixtures.group, "member": EndpointFixtures.member()]) }
        let group = try await GroupEndpoints(api: created.api(), database: database).create(name: "Club")
        try await database.writer.write { db in
            _ = try db.savePending(rule(id: "practice", groupId: group.id))
        }
        let server = StubServer { _ in (204, nil) }
        try await GroupEndpoints(api: server.api(), database: database).leave(group.id)

        let (groups, rules) = try await database.reader.read { db in
            (try ScheduleGroup.fetchCount(db), try ScheduleRule.fetchCount(db))
        }
        #expect(groups == 0)
        #expect(rules == 0)
    }

    @Test func aGroupLimitOpensThePaywall() async throws {
        let server = StubServer { _ in (402, ["error": "Upgrade to create more groups", "code": "group_limit"]) }
        do {
            _ = try await GroupEndpoints(api: server.api(), database: database).create(name: "Club")
            Issue.record("expected a refusal")
        } catch let error as APIError {
            #expect(error.limitCode == "group_limit")
        }
        #expect(try await database.reader.read { try ScheduleGroup.fetchCount($0) } == 0)
    }

    @Test func updateSendsOnlyWhatChanged() async throws {
        var row = EndpointFixtures.group
        row.removeValue(forKey: "ownerPlan")
        let server = StubServer { [row] _ in (200, row) }
        let groups = GroupEndpoints(api: server.api(), database: database)
        try await groups.update("g1", GroupPatch(eventPolicy: .editors, workFrom: .clear, workTo: .set(1020)))

        let request = try #require(server.requests.first)
        #expect(call(request) == "PATCH /v1/groups/g1")
        #expect(request.body?.keys.sorted() == ["eventPolicy", "workFrom", "workTo"])
        #expect(request.body?["eventPolicy"] as? String == "editors")
        #expect(request.body?["workFrom"] is NSNull)
        #expect(request.body?["workTo"] as? Int == 1020)
    }

    @Test func deleteLeaveAndRemove() async throws {
        let server = StubServer { _ in (204, nil) }
        let groups = GroupEndpoints(api: server.api(), database: database)
        try await groups.delete("g1")
        try await groups.leave("g1")
        try await groups.removeMember(groupId: "g1", userId: "u2")
        try await groups.revokeInvite(groupId: "g1", inviteId: "i1")
        #expect(server.requests.map { call($0) } == [
            "DELETE /v1/groups/g1", "POST /v1/groups/g1/leave", "DELETE /v1/groups/g1/members/u2",
            "DELETE /v1/groups/g1/invites/i1",
        ])
    }

    @Test func setsAMembersRole() async throws {
        let server = StubServer { _ in (200, EndpointFixtures.member(id: "m2", userId: "u2", role: "editor")) }
        let member = try await GroupEndpoints(api: server.api(), database: database).setRole(groupId: "g1", userId: "u2", role: .editor)
        #expect(call(server.requests.first) == "PATCH /v1/groups/g1/members/u2")
        #expect(server.requests.first?.body?["role"] as? String == "editor")
        #expect(member.role == .editor)
    }

    @Test func readsAMissingOrUnknownInviteKindAsAGroup() throws {
        let base = #"{"invite":{"id":"i1","email":"a@b.cz","role":"member","expiresAt":"2026-10-15T10:00:00.000Z"},"link":"l","emailed":false,"groupName":"Club","invitedByName":null"#
        for json in [base + "}", base + #","kind":"guild"}"#] {
            #expect(try JSONDecoder().decode(CreatedInvite.self, from: Data(json.utf8)).inviteKind == .group)
        }
    }

    @Test func invitesAndListsInvites() async throws {
        let server = StubServer { request in
            if request.method == "POST" {
                return (201, [
                    "invite": ["id": "i1", "email": "bo@example.com", "role": "member", "expiresAt": "2026-10-15T10:00:00.000Z"],
                    "link": "syncday://invite/tok", "emailed": false, "groupName": "Club", "invitedByName": NSNull(),
                    "kind": "team",
                ])
            }
            return (200, ["invites": [[
                "id": "i1", "email": "bo@example.com", "role": "member", "status": "pending",
                "expiresAt": "2026-10-15T10:00:00.000Z", "createdAt": "2026-10-01T10:00:00.000Z",
            ]]])
        }
        let groups = GroupEndpoints(api: server.api(), database: database)
        let created = try await groups.invite(groupId: "g1", email: "bo@example.com", role: .member)
        let listed = try await groups.invites(groupId: "g1")

        #expect(call(server.requests[0]) == "POST /v1/groups/g1/invites")
        #expect(server.requests[0].body?["email"] as? String == "bo@example.com")
        #expect(server.requests[0].body?["role"] as? String == "member")
        #expect(created.link == "syncday://invite/tok")
        #expect(created.invitedByName == nil)
        #expect(created.inviteKind == .team)
        #expect(!created.emailed)
        #expect(call(server.requests[1]) == "GET /v1/groups/g1/invites")
        #expect(listed.map(\.status) == [.pending])
    }

    @Test func aMemberLimitSurfacesItsCode() async throws {
        let server = StubServer { _ in (402, ["error": "Full", "code": "member_limit"]) }
        await #expect(throws: APIError.http(status: 402, message: "Full", code: "member_limit", fields: [:])) {
            try await GroupEndpoints(api: server.api(), database: database).invite(groupId: "g1", email: "x@y.z", role: .member)
        }
    }
}
