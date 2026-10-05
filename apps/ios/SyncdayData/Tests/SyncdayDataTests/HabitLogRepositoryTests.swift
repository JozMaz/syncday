import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct HabitLogRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var logs: HabitLogRepository { HabitLogRepository(database) }

    private func since(_ date: LocalDate) throws -> [HabitLog] {
        try database.reader.read { try HabitLogRepository.since(date).fetchAll($0) }
    }

    private func seed(_ id: Id, author: Id?, createdAt: Timestamp) throws {
        try database.writer.write { db in
            _ = try db.savePending(HabitLog(
                id: id, habitId: "h1", date: "2026-08-25", amount: 250, minute: 600, authorId: author,
                createdAt: createdAt, updatedAt: createdAt
            ))
        }
    }

    @Test func aLogFollowsItsHabitsGroup() async throws {
        let habit = try await HabitRepository(database).create(waterDraft(), audience: HabitAudience(groupId: "g1"), sortOrder: 0)
        try await logs.log(habit, on: "2026-08-25", minute: 600, amount: 250)
        let log = try #require(try since("2026-08-25").first)
        #expect(log.groupId == "g1")
        #expect(log.amount == 250)
        #expect(try since("2026-08-26").isEmpty)
    }

    @Test func undoTakesBackTheViewersLatestLogOnly() async throws {
        try seed("mine-old", author: "me", createdAt: "2026-08-25T08:00:00.000Z")
        try seed("mine-new", author: "me", createdAt: "2026-08-25T09:00:00.000Z")
        try seed("theirs", author: "them", createdAt: "2026-08-25T10:00:00.000Z")
        try await logs.undoLast("h1", on: "2026-08-25", viewerId: "me")
        #expect(Set(try since("2026-08-25").map(\.id)) == ["mine-old", "theirs"])
    }

    @Test func undoCountsUnstampedLogsAsTheViewers() async throws {
        try seed("theirs", author: "them", createdAt: "2026-08-25T10:00:00.000Z")
        try seed("unstamped", author: nil, createdAt: "2026-08-25T09:00:00.000Z")
        try await logs.undoLast("h1", on: "2026-08-25", viewerId: "me")
        #expect(try since("2026-08-25").map(\.id) == ["theirs"])
    }

    @Test func undoWithoutAViewerOnlyTouchesUnstampedLogs() async throws {
        try seed("theirs", author: "them", createdAt: "2026-08-25T10:00:00.000Z")
        try await logs.undoLast("h1", on: "2026-08-25", viewerId: nil)
        #expect(try since("2026-08-25").map(\.id) == ["theirs"])
    }
}
