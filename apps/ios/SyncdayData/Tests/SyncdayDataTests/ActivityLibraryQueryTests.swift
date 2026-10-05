import SyncdayCore
import Testing
@testable import SyncdayData

struct ActivityLibraryQueryTests {
    let database = try! AppDatabase.inMemory()
    var activities: ActivityRepository { ActivityRepository(database) }

    private func add(_ name: String, sortOrder: Int, groupId: Id? = nil) async throws -> Activity {
        try await activities.create(
            ActivityDraft(name: name, symbol: "star.fill", color: .blue, defaultDurationMin: 60, sortOrder: sortOrder, groupId: groupId)
        )
    }

    private func library() async throws -> [String] {
        try await database.reader.read { try ActivityRepository.library($0) }.map(\.name)
    }

    @Test func listsTheStoredOrderThenTheName() async throws {
        _ = try await add("Run", sortOrder: 1)
        _ = try await add("Gym", sortOrder: 1)
        _ = try await add("Work", sortOrder: 0)
        #expect(try await library() == ["Work", "Gym", "Run"])
    }

    @Test func keepsHiddenAndSharedActivitiesButDropsDeletedOnes() async throws {
        let hidden = try await add("Nap", sortOrder: 0)
        _ = try await add("Standup", sortOrder: 1, groupId: "g1")
        let gone = try await add("Old", sortOrder: 2)
        try await activities.setArchived(hidden.id, true)
        try await activities.delete(gone.id)
        #expect(try await library() == ["Nap", "Standup"])
    }

    @Test func reorderingFollowsTheNewOrder() async throws {
        let a = try await add("A", sortOrder: 0)
        let b = try await add("B", sortOrder: 1)
        let c = try await add("C", sortOrder: 2)
        try await activities.reorder([c.id, a.id, b.id])
        #expect(try await library() == ["C", "A", "B"])
    }
}
