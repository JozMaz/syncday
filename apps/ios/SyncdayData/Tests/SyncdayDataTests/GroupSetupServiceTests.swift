import SyncdayCore
import Foundation
import Testing
@testable import SyncdayData

private actor InviteLog {
    private(set) var emails: [String] = []
    func record(_ invite: CreatedInvite) { emails.append(invite.invite.email) }
}

private func invite(_ email: String) -> [String: Any] {
    [
        "invite": ["id": "i-\(email)", "email": email, "role": "member", "expiresAt": "2026-10-15T10:00:00.000Z"],
        "link": "syncday://invite/t", "emailed": false, "groupName": "Club", "invitedByName": "Eva",
    ]
}

private func server() -> StubServer {
    StubServer { request in
        switch (request.method, request.path) {
        case ("POST", "/v1/groups"): (201, ["group": EndpointFixtures.group, "member": EndpointFixtures.member()])
        case ("PATCH", _): (200, EndpointFixtures.group)
        case ("POST", "/v1/groups/g1/invites"): (201, invite(request.body?["email"] as? String ?? ""))
        default: (404, nil)
        }
    }
}

struct GroupSetupServiceTests {
    let database = try! AppDatabase.inMemory()

    private func service(_ server: StubServer) -> GroupSetupService {
        GroupSetupService(groups: GroupEndpoints(api: server.api(), database: database), database: database)
    }

    @Test func keepsTheServersPolicyWhenItAlreadyMatches() async throws {
        let server = server()
        let group = try await service(server).create(GroupSetup(name: "Novaks", policy: .everyone), startDate: "2026-10-02")

        #expect(group.id == "g1")
        #expect(server.requests.map { "\($0.method) \($0.path)" } == ["POST /v1/groups"])
        #expect(try fetchAll(database, ScheduleRule.self).isEmpty)
    }

    @Test func setsADifferentPolicyAndInvitesEachAddressInTurn() async throws {
        let server = server()
        let log = InviteLog()
        try await service(server).create(
            GroupSetup(name: "ACME", policy: .editors, emails: [" Ann@Example.com ", "bob@example.com"]),
            startDate: "2026-10-02"
        ) { await log.record($0) }

        #expect(server.requests.map { "\($0.method) \($0.path)" } == [
            "POST /v1/groups", "PATCH /v1/groups/g1", "POST /v1/groups/g1/invites", "POST /v1/groups/g1/invites",
        ])
        #expect(server.requests[1].body?["eventPolicy"] as? String == "editors")
        #expect(server.requests[2].body?["role"] as? String == "member")
        #expect(await log.emails == ["ann@example.com", "bob@example.com"])
    }

    @Test func thePracticeTemplateAddsATuesdayAndThursdayEvening() async throws {
        try await service(server()).create(
            GroupSetup(name: "Tuesday football", policy: .owner, practice: true), startDate: "2026-10-02"
        )

        let activity = try #require(try fetchAll(database, Activity.self).first)
        let rule = try #require(try fetchAll(database, ScheduleRule.self).first)
        #expect(activity.name == "Practice")
        #expect(activity.groupId == "g1")
        #expect(activity.defaultDurationMin == 90)
        #expect(rule.activityId == activity.id)
        #expect(rule.groupId == "g1")
        #expect(rule.freq == .weekly)
        #expect(rule.byWeekday == WeekdayMask(.tuesday, .thursday))
        #expect(rule.startMinute == 18 * 60)
        #expect(rule.durationMin == 90)
        #expect(rule.startDate == "2026-10-02")
        #expect(try syncStatusOf(database, "scheduleRules", rule.id) == "pending")
    }
}
