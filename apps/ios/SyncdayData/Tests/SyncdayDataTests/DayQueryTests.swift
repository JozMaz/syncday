import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct DayQueryTests {
    let database = try! AppDatabase.inMemory()

    private func snapshot(_ date: LocalDate) async throws -> DaySnapshot {
        try await database.reader.read { try DaySnapshot.fetch($0, on: date) }
    }

    @Test func carriesTheNextDaySoNextUpSurvivesTheEvening() async throws {
        let rules = RuleRepository(database)
        _ = try await rules.create(RuleDraft(activityId: "a1", startMinute: 1200, durationMin: 60, startDate: "2026-10-02"))
        _ = try await rules.create(RuleDraft(activityId: "a1", startMinute: 480, durationMin: 30, startDate: "2026-10-03"))

        let day = try await snapshot("2026-10-02")
        #expect(day.segments.map(\.startMinute) == [1200])
        #expect(day.nextDay.map(\.startMinute) == [480])
    }

    @Test func leavesOutTheTailOfABlockAlreadyRunningPastMidnight() async throws {
        let rules = RuleRepository(database)
        _ = try await rules.create(RuleDraft(activityId: "a1", startMinute: 1380, durationMin: 480, startDate: "2026-10-02"))
        _ = try await rules.create(RuleDraft(activityId: "a1", startMinute: 540, durationMin: 30, startDate: "2026-10-03"))

        let day = try await snapshot("2026-10-02")
        #expect(day.segments.map(\.startMinute) == [1380])
        #expect(day.nextDay.map(\.startMinute) == [540])
        // The day after still shows the tail as its own first block.
        #expect(try await snapshot("2026-10-03").segments.map(\.startMinute) == [0, 540])
    }

    @Test func looksUpMarksAndPerDayChecklists() async throws {
        let rule = try await RuleRepository(database).create(
            RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, freq: .daily, detailScope: .day, startDate: "2026-10-01")
        )
        let checklist = ChecklistRepository(database)
        try await checklist.add(rule.id, scope: "2026-10-02", text: "Today's line", existing: [])
        try await checklist.add(rule.id, scope: "2026-10-03", text: "Tomorrow's line", existing: [])
        try await MarkRepository(database).mark(rule.id, on: "2026-10-02", .done)

        let day = try await snapshot("2026-10-02")
        let segment = try #require(day.segments.first)
        #expect(day.mark(of: segment) == .done)
        #expect(day.checklist(for: segment).map(\.text) == ["Today's line"])
    }
}
