import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct HabitHistoryQueryTests {
    let database = try! AppDatabase.inMemory()

    private func history(viewerId: Id? = "me") async throws -> [HabitHistory] {
        try await database.reader.read { try HabitHistory.fetch($0, today: "2026-09-30", viewerId: viewerId) }
    }

    private func log(_ habitId: Id, _ date: LocalDate, _ amount: Int, author: Id?) throws {
        try database.writer.write { db in
            let now = timestamp()
            _ = try db.savePending(HabitLog(
                id: newId(), habitId: habitId, date: date, amount: amount, minute: 600, authorId: author,
                createdAt: now, updatedAt: now
            ))
        }
    }

    @Test func countsTheViewersOwnLogsTowardsTheirStreak() async throws {
        let habit = try await HabitRepository(database).create(waterDraft(), audience: HabitAudience(), sortOrder: 0)
        try log(habit.id, "2026-09-29", 2000, author: "me")
        try log(habit.id, "2026-09-30", 1000, author: nil)
        try log(habit.id, "2026-09-30", 1000, author: "me")
        try log(habit.id, "2026-09-28", 2000, author: "someone else")

        let water = try #require(try await history().first)
        #expect(water.streak == 2)
        #expect(water.totals["2026-09-30"] == 2000)
        #expect(water.totals["2026-09-28"] == nil)
        #expect(water.progress(on: "2026-09-30") == 1)
    }

    @Test func leavesOutGoalsSetForSomebodyElseAndArchivedOnes() async throws {
        let habits = HabitRepository(database)
        try await habits.create(waterDraft(), audience: HabitAudience(groupId: "g1", assigneeId: "kid"), sortOrder: 0)
        let archived = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 1)
        try await habits.update(archived.id) { $0.isArchived = true }
        let mine = try await habits.create(waterDraft(), audience: HabitAudience(groupId: "g1", assigneeId: "me"), sortOrder: 2)

        #expect(try await history().map(\.id) == [mine.id])
    }
}
