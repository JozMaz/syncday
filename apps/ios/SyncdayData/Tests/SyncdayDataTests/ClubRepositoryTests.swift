import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct ClubRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var club: ClubRepository { ClubRepository(database) }

    private var responses: [EventResponse] {
        get throws { try database.reader.read { try ClubRepository.responses().fetchAll($0) } }
    }

    @Test func answeringTwiceUpdatesTheSameRow() async throws {
        try await club.answer("r1", on: "2026-08-25", groupId: "g1", .going, viewerId: "me")
        try await club.answer("r1", on: "2026-08-25", groupId: "g1", .no, viewerId: "me")
        #expect(try responses.map(\.answer) == [.no])
        #expect(try responses.map(\.groupId) == ["g1"])
    }

    @Test func neverOverwritesSomeoneElsesAnswer() async throws {
        try await database.writer.write { db in
            _ = try db.savePending(EventResponse(
                id: "theirs", ruleId: "r1", occurrenceDate: "2026-08-25", answer: .going, groupId: "g1", authorId: "them",
                createdAt: "t", updatedAt: "t"
            ))
        }
        try await club.answer("r1", on: "2026-08-25", groupId: "g1", .maybe, viewerId: "me")
        let all = try responses.sorted { $0.id < $1.id }
        #expect(all.count == 2)
        #expect(all.first { $0.id == "theirs" }?.answer == .going)
        #expect(all.first { $0.id != "theirs" }?.answer == .maybe)
    }

    @Test func notesListNewestFirst() async throws {
        try await database.writer.write { db in
            _ = try db.savePending(GroupNote(id: "old", groupId: "g1", text: "Old", createdAt: "2026-08-01T00:00:00.000Z", updatedAt: "t"))
        }
        try await club.post("g1", text: "New")
        let notes = try await database.reader.read { try ClubRepository.notes().fetchAll($0) }
        #expect(notes.map(\.text) == ["New", "Old"])
        #expect(notes[0].groupId == "g1")
    }

    @Test func groupNotesKeepToThatGroupNewestFirst() async throws {
        try await club.post("g1", text: "First")
        try await club.post("g2", text: "Elsewhere")
        try await database.writer.write { db in
            _ = try db.savePending(GroupNote(id: "late", groupId: "g1", text: "Latest", createdAt: "2099-01-01T00:00:00.000Z", updatedAt: "t"))
        }
        let notes = try await database.reader.read { try ClubRepository.notes($0, in: "g1", limit: 1) }
        #expect(notes.map(\.text) == ["Latest"])
    }
}
