import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct EventQueryTests {
    let database = try! AppDatabase.inMemory()

    private func snapshot(_ ruleId: Id) async throws -> EventSnapshot {
        try await database.reader.read { try EventSnapshot.fetch($0, ruleId: ruleId) }
    }

    private func create(_ draft: RuleDraft) async throws -> ScheduleRule {
        try await RuleRepository(database).create(draft)
    }

    @Test func isEmptyOnceTheEventIsDeleted() async throws {
        let rule = try await create(RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, startDate: "2026-10-01"))
        try await RuleRepository(database).delete(rule.id)
        #expect(try await snapshot(rule.id).rule == nil)
        #expect(try await snapshot("missing").occurrence(on: "2026-10-01") == nil)
    }

    @Test func findsTheOccurrenceOnTheDayOrTheEveningBefore() async throws {
        let sleep = try await create(RuleDraft(activityId: "a1", startMinute: 1380, durationMin: 480, freq: .daily, startDate: "2026-10-01"))
        let event = try await snapshot(sleep.id)
        #expect(event.occurrence(on: "2026-10-02")?.date == "2026-10-02")

        let once = try await create(RuleDraft(activityId: "a1", startMinute: 1380, durationMin: 480, startDate: "2026-10-01"))
        let oneOff = try await snapshot(once.id)
        #expect(oneOff.occurrence(on: "2026-10-02")?.date == "2026-10-01")
        #expect(oneOff.occurrence(on: "2026-10-03") == nil)
    }

    @Test func carriesTheEventsMarksChecklistAndAnswers() async throws {
        try await database.writer.write { db in _ = try db.savePending(activity()) }
        let rule = try await create(
            RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, freq: .daily, startDate: "2026-10-01", groupId: "g1")
        )
        let other = try await create(RuleDraft(activityId: "a1", startMinute: 600, durationMin: 60, startDate: "2026-10-01"))
        try await MarkRepository(database).mark(rule.id, on: "2026-10-02", .done)
        try await MarkRepository(database).mark(other.id, on: "2026-10-02", .skipped)
        try await ChecklistRepository(database).add(rule.id, scope: nil, text: "Series", existing: [])
        try await ChecklistRepository(database).add(rule.id, scope: "2026-10-02", text: "Day", existing: [])
        try await ClubRepository(database).answer(rule.id, on: "2026-10-02", groupId: "g1", .going, viewerId: "me")

        let event = try await snapshot(rule.id)
        let occurrence = try #require(event.occurrence(on: "2026-10-02"))
        #expect(event.mark(of: occurrence) == .done)
        #expect(event.marks.count == 1)
        #expect(event.activities["a1"]?.name == "Work")
        #expect(event.checklist(scope: nil).map(\.text) == ["Series"])
        #expect(event.checklist(scope: "2026-10-02").map(\.text) == ["Day"])
        #expect(event.rsvp(on: "2026-10-02", viewerId: "me").mine == .going)
        #expect(event.rsvp(on: "2026-10-03", viewerId: "me").mine == nil)
    }
}
