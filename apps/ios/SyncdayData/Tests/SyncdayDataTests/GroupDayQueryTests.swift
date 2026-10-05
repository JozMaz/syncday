import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct GroupDayQueryTests {
    let database = try! AppDatabase.inMemory()

    private func plan(_ activityId: Id, at minute: Minutes, groupId: Id?, from date: LocalDate = "2026-10-02") async throws {
        _ = try await RuleRepository(database).create(
            RuleDraft(activityId: activityId, startMinute: minute, durationMin: 60, freq: .daily, startDate: date, groupId: groupId)
        )
    }

    @Test func listsOnlyThatGroupsPlansInOrderWithTheirActivities() async throws {
        let activity = try await ActivityRepository(database).create(
            ActivityDraft(name: "Practice", symbol: "figure.run", color: .teal, defaultDurationMin: 60, groupId: "g1")
        )
        try await plan(activity.id, at: 1080, groupId: "g1")
        try await plan(activity.id, at: 540, groupId: "g1")
        try await plan(activity.id, at: 600, groupId: "g2")
        try await plan(activity.id, at: 700, groupId: nil)

        let day = try await database.reader.read { try GroupDay.fetch($0, groupId: "g1", on: "2026-10-02") }
        #expect(day.plans.map(\.startMinute) == [540, 1080])
        #expect(day.activities[activity.id]?.name == "Practice")
    }

    @Test func leavesOutTheTailOfYesterdaysLatePlans() async throws {
        try await plan("a1", at: 1380, groupId: "g1", from: "2026-10-01")
        let day = try await database.reader.read { try GroupDay.fetch($0, groupId: "g1", on: "2026-10-02") }
        #expect(day.plans.map(\.date) == ["2026-10-02"])
    }
}
