import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct RuleRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var rules: RuleRepository { RuleRepository(database) }

    @Test func createsAPendingRuleWithoutAnAuthor() async throws {
        let created = try await rules.create(
            RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, freq: .weekly, byWeekday: .workdays, startDate: "2026-08-24", groupId: "g1")
        )
        #expect(created.authorId == nil)
        #expect(created.groupId == "g1")
        #expect(try syncStatusOf(database, "scheduleRules", created.id) == "pending")
        #expect(try await rules.get(created.id) == created)
    }

    @Test func updatesInPlace() async throws {
        let created = try await rules.create(RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, startDate: "2026-08-24"))
        try markAllSynced(database, "scheduleRules")
        try await rules.update(created.id) { $0.title = "Standup" }
        #expect(try await rules.get(created.id)?.title == "Standup")
        #expect(try syncStatusOf(database, "scheduleRules", created.id) == "pending")
    }

    @Test func deletingTombstonesTheRuleAndItsOverrides() async throws {
        try await database.writer.write { db in
            try db.savePending(rule())
            try db.savePending(OccurrenceOverride(id: "o1", ruleId: "r1", occurrenceDate: "2026-08-25", createdAt: "t", updatedAt: "t"))
            try db.savePending(OccurrenceOverride(id: "o2", ruleId: "r2", occurrenceDate: "2026-08-25", createdAt: "t", updatedAt: "t"))
        }
        try await rules.delete("r1")
        let overrides = try fetchAll(database, OccurrenceOverride.self)
        #expect(try await rules.get("r1")?.deletedAt != nil)
        #expect(overrides.first { $0.id == "o1" }?.deletedAt != nil)
        #expect(overrides.first { $0.id == "o2" }?.deletedAt == nil)
        #expect(try await database.reader.read { try RuleRepository.active().fetchCount($0) } == 0)
    }

    @Test func duplicatingMakesAOneOffOnThatDay() async throws {
        try await database.writer.write { db in
            _ = try db.savePending(rule(groupId: "g1").with {
                $0.title = "Standup"
                $0.priority = .high
                $0.assigneeId = "bob"
                $0.untilDate = "2026-12-31"
            })
        }
        let copy = try #require(try await rules.duplicate("r1", on: "2026-09-02"))
        #expect(copy.id != "r1")
        #expect(copy.freq == .none)
        #expect(copy.byWeekday == nil)
        #expect(copy.untilDate == nil)
        #expect(copy.startDate == "2026-09-02")
        #expect(copy.title == "Standup")
        #expect(copy.priority == .high)
        #expect(copy.assigneeId == nil)
        #expect(copy.groupId == nil)
        #expect(copy.authorId == nil)
        #expect(try await rules.duplicate("r1", on: "2026-09-02", groupId: "g2")?.groupId == "g2")
        #expect(try await rules.duplicate("missing", on: "2026-09-02") == nil)
    }
}
