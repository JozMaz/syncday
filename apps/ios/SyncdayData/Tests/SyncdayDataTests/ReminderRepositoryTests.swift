import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct ReminderRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var reminders: ReminderRepository { ReminderRepository(database) }

    @Test func replacingTombstonesTheOldSetThenInserts() async throws {
        try await reminders.replace(forRule: "r1", with: [ReminderSpec(anchor: .start, offsetMin: -5)])
        try await reminders.replace(forRule: "r2", with: [ReminderSpec(anchor: .end, offsetMin: 0)])
        try await reminders.replace(forRule: "r1", with: [ReminderSpec(anchor: .start, offsetMin: -10), ReminderSpec(anchor: .end, offsetMin: 0)])

        let all = try fetchAll(database, Reminder.self).filter { $0.ruleId == "r1" }
        #expect(all.count == 3)
        #expect(all.filter { $0.deletedAt != nil }.map(\.offsetMin) == [-5])
        #expect(Set(try await reminders.list(forRule: "r1")) == [ReminderSpec(anchor: .start, offsetMin: -10), ReminderSpec(anchor: .end, offsetMin: 0)])
        #expect(try await reminders.list(forRule: "r2") == [ReminderSpec(anchor: .end, offsetMin: 0)])
    }

    @Test func anEmptySetClearsTheRule() async throws {
        try await reminders.replace(forRule: "r1", with: [ReminderSpec(anchor: .start, offsetMin: -5)])
        try await reminders.replace(forRule: "r1", with: [])
        #expect(try await reminders.list(forRule: "r1").isEmpty)
        #expect(try await database.reader.read { try ReminderRepository.active().fetchCount($0) } == 0)
    }

    @Test func disabledRemindersAreNotListed() async throws {
        try await reminders.replace(forRule: "r1", with: [ReminderSpec(anchor: .start, offsetMin: -5)])
        try await database.writer.write { try $0.execute(sql: "UPDATE reminders SET enabled = 0") }
        #expect(try await reminders.list(forRule: "r1").isEmpty)
    }
}
