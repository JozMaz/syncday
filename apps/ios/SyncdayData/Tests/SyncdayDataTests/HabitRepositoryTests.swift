import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

func waterDraft() -> HabitDraft {
    HabitDraft(name: "Water", symbol: "drop", color: .blue, kind: .water, unit: .ml, target: 2000, step: 250, windowFrom: 480, windowTo: 1320)
}

struct HabitRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var habits: HabitRepository { HabitRepository(database) }

    @Test func createsWithTheAudienceAndNoAuthor() async throws {
        let habit = try await habits.create(waterDraft(), audience: HabitAudience(groupId: "g1", assigneeId: "bob"), sortOrder: 3)
        #expect(habit.groupId == "g1")
        #expect(habit.assigneeId == "bob")
        #expect(habit.authorId == nil)
        #expect(habit.sortOrder == 3)
        #expect(habit.isArchived == false)
        #expect(try syncStatusOf(database, "habits", habit.id) == "pending")
        #expect(try await habits.find(habit.id) == habit)
    }

    @Test func appendsAfterTheHabitsAlreadyThere() async throws {
        let first = try await habits.append(waterDraft(), audience: HabitAudience())
        let second = try await habits.append(waterDraft(), audience: HabitAudience(groupId: "g1"))
        #expect(first.sortOrder == 0)
        #expect(second.sortOrder == 1)
        #expect(second.groupId == "g1")
    }

    @Test func listsInOrderAndHidesDeleted() async throws {
        let second = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 1)
        let first = try await habits.create(waterDraft(), audience: HabitAudience(), sortOrder: 0)
        try await habits.update(second.id) { $0.name = "Steps" }
        #expect(try await database.reader.read { try HabitRepository.active().fetchAll($0) }.map(\.id) == [first.id, second.id])
        try await habits.delete(first.id)
        #expect(try await database.reader.read { try HabitRepository.active().fetchAll($0) }.map(\.name) == ["Steps"])
    }
}
