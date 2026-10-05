import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct MarkRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var marks: MarkRepository { MarkRepository(database) }

    private var live: [OccurrenceMark] {
        get throws { try database.reader.read { try MarkRepository.active().fetchAll($0) } }
    }

    @Test func marksClearsAndRevivesTheSameRow() async throws {
        try await marks.mark("r1", on: "2026-08-25", .done)
        let first = try #require(try live.first)
        try await marks.clear("r1", on: "2026-08-25")
        #expect(try live.isEmpty)
        try await marks.mark("r1", on: "2026-08-25", .skipped)
        #expect(try live.map(\.id) == [first.id])
        #expect(try live.map(\.outcome) == [.skipped])
    }

    @Test func updatesEveryCopyOfTheOccurrence() async throws {
        try await database.writer.write { db in
            for id in ["m1", "m2"] {
                try db.savePending(OccurrenceMark(id: id, ruleId: "r1", occurrenceDate: "2026-08-25", outcome: .skipped, createdAt: "t", updatedAt: "t"))
            }
            try db.savePending(OccurrenceMark(id: "m3", ruleId: "r1", occurrenceDate: "2026-08-26", outcome: .skipped, createdAt: "t", updatedAt: "t"))
        }
        try await marks.mark("r1", on: "2026-08-25", .done)
        let all = try fetchAll(database, OccurrenceMark.self).sorted { $0.id < $1.id }
        #expect(all.map(\.outcome) == [.done, .done, .skipped])
    }
}
