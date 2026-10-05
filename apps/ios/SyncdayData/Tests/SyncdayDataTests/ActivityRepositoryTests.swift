import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

private func status(_ database: AppDatabase, _ table: String, _ id: Id) throws -> String? {
    try database.reader.read { try String.fetchOne($0, sql: "SELECT syncStatus FROM \(table) WHERE id = ?", arguments: [id]) }
}

struct ActivityRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var activities: ActivityRepository { ActivityRepository(database) }

    @Test func createsAPendingActivity() async throws {
        let gym = try await activities.create(ActivityDraft(name: "Gym", symbol: "dumbbell", color: .red, defaultDurationMin: 60))
        #expect(gym.createdAt == gym.updatedAt)
        #expect(try status(database, "activities", gym.id) == "pending")
        #expect(try await database.reader.read { try ActivityRepository.active().fetchAll($0) }.map(\.name) == ["Gym"])
    }

    @Test func anEditQueuesASyncedRowAgain() async throws {
        let gym = try await activities.create(ActivityDraft(name: "Gym", symbol: "dumbbell", color: .red, defaultDurationMin: 60))
        try await database.writer.write { try $0.execute(sql: "UPDATE activities SET syncStatus = 'synced'") }
        try await activities.update(gym.id) { $0.name = "Lift" }
        #expect(try status(database, "activities", gym.id) == "pending")
        let saved = try await database.reader.read { try Activity.fetchOne($0, key: gym.id) }
        #expect(saved?.name == "Lift")
        #expect(saved.map { $0.updatedAt >= gym.updatedAt } == true)
    }

    @Test func deletingTakesItsPlansAndTheirOverridesAlong() async throws {
        let gym = try await activities.create(ActivityDraft(name: "Gym", symbol: "dumbbell", color: .red, defaultDurationMin: 60))
        try await database.writer.write { db in
            try db.savePending(rule(id: "plan").with { $0.activityId = gym.id })
            try db.savePending(OccurrenceOverride(id: "o1", ruleId: "plan", occurrenceDate: "2026-08-25", createdAt: "t", updatedAt: "t"))
            try db.savePending(OccurrenceOverride(id: "o2", ruleId: "other", occurrenceDate: "2026-08-25", activityId: gym.id, createdAt: "t", updatedAt: "t"))
        }
        #expect(try await activities.usage(gym.id) == 1)
        try await activities.delete(gym.id)

        let (plan, own, borrowed, gone) = try await database.reader.read { db in
            (try ScheduleRule.fetchOne(db, key: "plan"), try OccurrenceOverride.fetchOne(db, key: "o1"),
             try OccurrenceOverride.fetchOne(db, key: "o2"), try Activity.fetchOne(db, key: gym.id))
        }
        #expect(plan?.deletedAt != nil)
        #expect(own?.deletedAt != nil)
        #expect(borrowed?.deletedAt == nil)
        #expect(borrowed?.activityId == nil)
        #expect(gone?.deletedAt != nil)
    }

    @Test func reusesAMatchingGroupActivityInsteadOfCopying() async throws {
        let mine = try await activities.create(ActivityDraft(name: "Gym", symbol: "dumbbell", color: .red, defaultDurationMin: 60))
        let copied = try await activities.ensureInGroup(mine.id, groupId: "g1")
        #expect(copied != mine.id)
        let again = try await activities.ensureInGroup(mine.id, groupId: "g1")
        #expect(again == copied)
        #expect(try await activities.ensureInGroup(mine.id, groupId: nil) == mine.id)
    }
}

extension ScheduleRule {
    func with(_ change: (inout ScheduleRule) -> Void) -> ScheduleRule {
        var copy = self
        change(&copy)
        return copy
    }
}
