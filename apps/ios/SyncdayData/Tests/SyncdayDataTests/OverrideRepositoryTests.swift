import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct OverrideRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var overrides: OverrideRepository { OverrideRepository(database) }

    @Test func modifyingCreatesAnOverrideThatFollowsTheRuleIntoItsGroup() async throws {
        try await database.writer.write { db in _ = try db.savePending(rule(groupId: "g1")) }
        let id = try await overrides.modify("r1", on: "2026-08-25") { $0.startMinute = 600 }
        let row = try #require(try fetchAll(database, OccurrenceOverride.self).first)
        #expect(row.id == id)
        #expect(row.status == .modified)
        #expect(row.startMinute == 600)
        #expect(row.durationMin == nil)
        #expect(row.groupId == "g1")
        #expect(row.authorId == nil)
        #expect(try syncStatusOf(database, "occurrenceOverrides", id) == "pending")
    }

    @Test func aPersonalRuleGetsAPersonalOverride() async throws {
        try await database.writer.write { db in _ = try db.savePending(rule()) }
        try await overrides.cancel("r1", on: "2026-08-25")
        #expect(try fetchAll(database, OccurrenceOverride.self).first?.groupId == nil)
    }

    @Test func reusesATombstonedRowForTheSameDay() async throws {
        let first = try await overrides.modify("r1", on: "2026-08-25") {
            $0.title = "Moved"
            $0.notes = "Bring laptop"
        }
        try await overrides.restore("r1", on: "2026-08-25")
        #expect(try await database.reader.read { try OverrideRepository.active().fetchCount($0) } == 0)
        #expect(try await overrides.notes("r1", on: "2026-08-25") == nil)

        let second = try await overrides.modify("r1", on: "2026-08-25") { $0.notes = nil }
        let rows = try fetchAll(database, OccurrenceOverride.self)
        #expect(second == first)
        #expect(rows.count == 1)
        #expect(rows[0].deletedAt == nil)
        #expect(rows[0].title == "Moved")
        #expect(rows[0].notes == nil)
    }

    @Test func cancellingKeepsTheRowButFlipsItsStatus() async throws {
        let id = try await overrides.modify("r1", on: "2026-08-25") { $0.notes = "Note" }
        #expect(try await overrides.notes("r1", on: "2026-08-25") == "Note")
        #expect(try await overrides.cancel("r1", on: "2026-08-25") == id)
        #expect(try fetchAll(database, OccurrenceOverride.self).map(\.status) == [.cancelled])
        #expect(try await overrides.notes("r1", on: "2026-08-26") == nil)
    }
}
