import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct HabitQueryTests {
    let database = try! AppDatabase.inMemory()

    private func snapshot(_ date: LocalDate) async throws -> HabitSnapshot {
        try await database.reader.read { try HabitSnapshot.fetch($0, on: date) }
    }

    @Test func leavesOutArchivedAndDeletedHabits() async throws {
        let habits = HabitRepository(database)
        let kept = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 0)
        let archived = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 1)
        let deleted = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 2)
        try await habits.update(archived.id) { $0.isArchived = true }
        try await habits.delete(deleted.id)

        #expect(try await snapshot("2026-10-02").habits.map(\.id) == [kept.id])
    }

    @Test func keepsLogsAsFarBackAsTheHistoryReaches() async throws {
        let habit = try await HabitRepository(database).create(waterDraft(), audience: HabitAudience(), sortOrder: 0)
        let logs = HabitLogRepository(database)
        let today: LocalDate = "2026-10-02"
        try await logs.log(habit, on: today, minute: 600, amount: 250)
        try await logs.log(habit, on: today.adding(days: -habitHistoryDays), minute: 600, amount: 250)
        try await logs.log(habit, on: today.adding(days: -habitHistoryDays - 1), minute: 600, amount: 250)

        #expect(try await snapshot(today).logs.count == 2)
    }
}
