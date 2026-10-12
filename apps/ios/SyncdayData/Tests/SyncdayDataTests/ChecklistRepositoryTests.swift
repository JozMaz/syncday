import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct ChecklistRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var checklist: ChecklistRepository { ChecklistRepository(database) }

    @Test func addsAfterTheLastLineAndFollowsTheRuleIntoItsGroup() async throws {
        try await database.writer.write { db in _ = try db.savePending(rule(groupId: "g1")) }
        try await checklist.add("r1", scope: nil, text: "Pack", existing: [])
        let existing = try await checklist.items("r1", scope: nil)
        try await checklist.add("r1", scope: nil, text: "Leave", existing: existing)

        let items = try await checklist.items("r1", scope: nil)
        #expect(items.map(\.text) == ["Pack", "Leave"])
        #expect(items.map(\.sortOrder) == [0, 1])
        #expect(items.allSatisfy { $0.groupId == "g1" && $0.authorId == nil })
    }

    @Test func scopesLinesToTheSeriesOrOneDay() async throws {
        try await checklist.add("r1", scope: nil, text: "Series", existing: [])
        try await checklist.add("r1", scope: "2026-08-25", text: "Day", existing: [])
        #expect(try await checklist.items("r1", scope: nil).map(\.text) == ["Series"])
        #expect(try await checklist.items("r1", scope: "2026-08-25").map(\.text) == ["Day"])
        #expect(try fetchAll(database, ChecklistItem.self).allSatisfy { $0.groupId == nil })
    }

    @Test func ticksRenamesAndRemoves() async throws {
        try await checklist.add("r1", scope: nil, text: "Pack", existing: [])
        let item = try #require(try await checklist.items("r1", scope: nil).first)
        try await checklist.setDone([item.id], on: "2026-08-25")
        try await checklist.rename(item.id, to: "Pack bag")
        var saved = try #require(try await checklist.items("r1", scope: nil).first)
        #expect(saved.doneOn == "2026-08-25")
        #expect(saved.text == "Pack bag")
        try await checklist.setDone([item.id], on: nil)
        saved = try #require(try await checklist.items("r1", scope: nil).first)
        #expect(saved.doneOn == nil)
        try await checklist.remove(item.id)
        #expect(try await checklist.items("r1", scope: nil).isEmpty)
    }

    @Test func savingDraftsInsertsUpdatesAndRemovesInOnePass() async throws {
        try await database.writer.write { db in _ = try db.savePending(rule(groupId: "g1")) }
        try await checklist.saveDrafts("r1", scope: nil, [ChecklistDraft(text: "A"), ChecklistDraft(text: "B")])
        let first = try await checklist.items("r1", scope: nil)
        #expect(first.map(\.text) == ["A", "B"])

        try await checklist.saveDrafts("r1", scope: nil, [ChecklistDraft(text: "C"), ChecklistDraft(id: first[1].id, text: "B2")])
        let second = try await checklist.items("r1", scope: nil)
        #expect(second.map(\.text) == ["C", "B2"])
        #expect(second[1].id == first[1].id)
        #expect(second.allSatisfy { $0.groupId == "g1" })
        let removed = try fetchAll(database, ChecklistItem.self).first { $0.id == first[0].id }
        #expect(removed?.deletedAt != nil)
    }
}
