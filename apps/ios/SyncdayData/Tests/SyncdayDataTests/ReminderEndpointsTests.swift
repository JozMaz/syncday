import Foundation
import SyncdayCore
import Testing
@testable import SyncdayData

struct ReminderEndpointsTests {
    private let lunch = PlannedNotification(
        id: "o1:start:0", kind: .event, fireAt: Date(timeIntervalSince1970: 1_800_000_000.5), title: "Lunch",
        body: "Starting now · 12:00", data: ["ruleId": "r1"], slot: eventSlot
    )
    private let water = PlannedNotification(
        id: "habit:h1", kind: .habit, fireAt: Date(timeIntervalSince1970: 1_800_000_600), title: "Time for some water",
        body: "500 ml of 2 L so far.", categoryId: "habit.log.250.ml", data: ["habitId": "h1"], slot: habitSlot("h1")
    )
    private let briefing = PlannedNotification(
        id: "digest:1", kind: .digest, fireAt: Date(timeIntervalSince1970: 1_800_001_000), title: "Today", body: "3 plans"
    )

    @Test func sendsOnlyWhatHasASlotWithItsTimeInMilliseconds() async throws {
        let server = StubServer { _ in (204, nil) }
        try await ReminderEndpoints(api: server.api()).upload([lunch, water, briefing], token: "0aff10", deviceId: "d1")

        let request = try #require(server.requests.first)
        #expect("\(request.method) \(request.path)" == "PUT /v1/me/reminders")
        #expect(request.body?["token"] as? String == "0aff10")
        #expect(request.body?["deviceId"] as? String == "d1")
        let reminders = try #require(request.body?["reminders"] as? [[String: Any]])
        #expect(reminders.count == 2)
        #expect(reminders[0]["fireAt"] as? Int == 1_800_000_000_500)
        #expect(reminders[0]["slot"] as? String == "events")
        #expect(reminders[0]["thread"] as? String == "event")
        #expect(reminders[0]["category"] == nil)
        #expect(reminders[0]["data"] as? [String: String] == ["ruleId": "r1", "kind": "event"])
        #expect(reminders[1]["slot"] as? String == "habit:h1")
        #expect(reminders[1]["category"] as? String == "habit.log.250.ml")
    }

    @Test func aRefusalReachesTheCaller() async {
        let server = StubServer { _ in (409, ["error": "This device is not registered for notifications"]) }
        await #expect(throws: APIError.self) {
            try await ReminderEndpoints(api: server.api()).upload([lunch], token: "0aff10", deviceId: "d1")
        }
    }
}
