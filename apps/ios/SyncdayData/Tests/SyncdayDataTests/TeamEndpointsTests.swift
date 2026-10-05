import SyncdayCore
import Foundation
import Testing
@testable import SyncdayData

struct TeamEndpointsTests {
    @Test func fetchesAvailabilityForADay() async throws {
        let server = StubServer { _ in
            (200, ["date": "2026-10-02", "members": [
                ["userId": "u1", "shareBusy": true, "busy": [
                    ["startMinute": 540, "endMinute": 600, "title": "Standup", "ruleId": "r1"],
                    ["startMinute": 720, "endMinute": 780],
                ]],
                ["userId": "u2", "shareBusy": false, "busy": []],
            ]])
        }
        let date = try #require(LocalDate(parsing: "2026-10-02"))
        let availability = try await TeamEndpoints(api: server.api()).availability(groupId: "g1", date: date)

        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "GET /v1/groups/g1/availability")
        #expect(request.query == ["date": "2026-10-02"])
        #expect(availability.date == date)
        #expect(availability.members.first?.busy == [
            BusyBlock(startMinute: 540, endMinute: 600, title: "Standup", ruleId: "r1"),
            BusyBlock(startMinute: 720, endMinute: 780),
        ])
        #expect(availability.members.last?.shareBusy == false)
    }

    @Test func fetchesProgressForARange() async throws {
        let server = StubServer { _ in
            (200, ["from": "2026-09-01", "to": "2026-09-30", "days": 30, "members": [
                ["userId": "u1", "planned": 10, "done": 7, "missed": 2],
            ]])
        }
        let from = try #require(LocalDate(parsing: "2026-09-01"))
        let to = try #require(LocalDate(parsing: "2026-09-30"))
        let progress = try await TeamEndpoints(api: server.api()).progress(groupId: "g1", from: from, to: to)

        let request = try #require(server.requests.first)
        #expect(request.path == "/v1/groups/g1/progress")
        #expect(request.query == ["from": "2026-09-01", "to": "2026-09-30"])
        #expect(progress.days == 30)
        #expect(progress.members == [MemberProgressCounts(userId: "u1", planned: 10, done: 7, missed: 2)])
    }

    @Test func setsShareBusy() async throws {
        let server = StubServer { _ in (200, ["shareBusy": true]) }
        #expect(try await TeamEndpoints(api: server.api()).setShareBusy(groupId: "g1", true))
        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PATCH /v1/groups/g1/sharing")
        #expect(request.body?["shareBusy"] as? Bool == true)
    }

    @Test func aFreeGroupNeedsPro() async throws {
        let server = StubServer { _ in (402, ["error": "Pro", "code": "pro_required"]) }
        do {
            _ = try await TeamEndpoints(api: server.api()).availability(groupId: "g1", date: LocalDate(parsing: "2026-10-02")!)
            Issue.record("expected a refusal")
        } catch let error as APIError {
            #expect(error.limitCode == "pro_required")
        }
    }
}
