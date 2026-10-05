import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct EventRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var events: EventRepository { EventRepository(database) }

    private let monday: LocalDate = "2026-08-24"
    private let tuesday: LocalDate = "2026-08-25"

    private func draft(freq: Frequency = .daily) -> EventDraft {
        EventDraft(activityId: "a1", startMinute: 540, durationMin: 60, freq: freq, startDate: monday, reminders: [
            ReminderSpec(anchor: .start, offsetMin: -10),
        ])
    }

    private func load(_ ruleId: Id, on date: LocalDate) async throws -> EventEdit {
        try #require(try await events.load(ruleId, on: date))
    }

    @Test func createsTheRuleWithItsRemindersAndDetails() async throws {
        let details = EventDetailsDraft(series: DetailsLayer(notes: "  Bring kit ", checklist: [ChecklistDraft(text: "Shoes")]))
        let id = try await events.create(draft(), details: details)

        let edit = try await load(id, on: monday)
        #expect(edit.draft.startMinute == 540)
        #expect(edit.draft.reminders == [ReminderSpec(anchor: .start, offsetMin: -10)])
        #expect(edit.details.series.notes == "Bring kit")
        #expect(edit.details.series.checklist.map(\.text) == ["Shoes"])
        #expect(try await OverrideRepository(database).notes(id, on: monday) == nil)
    }

    @Test func aOneOffAlwaysKeepsItsDetailsOnTheSeries() async throws {
        let details = EventDetailsDraft(scope: .day, series: DetailsLayer(notes: "Once"))
        let id = try await events.create(draft(freq: .none), details: details)
        let rule = try #require(try await RuleRepository(database).get(id))
        #expect(rule.detailScope == .series)
        #expect(rule.notes == "Once")
    }

    @Test func savingOneDayLeavesTheSeriesAlone() async throws {
        let id = try await events.create(draft(), details: EventDetailsDraft())
        var changed = draft()
        changed.startMinute = 600
        changed.reminders = []
        let loaded = try await load(id, on: tuesday).details

        try await events.save(id, on: tuesday, changed, details: loaded, loaded: loaded, scope: .occurrence)

        #expect(try await RuleRepository(database).get(id)?.startMinute == 540)
        #expect(try await ReminderRepository(database).list(forRule: id).count == 1)
        #expect(try await load(id, on: tuesday).draft.startMinute == 600)
        #expect(try await load(id, on: monday).draft.startMinute == 540)
    }

    @Test func savingTheSeriesRewritesTheRuleAndReminders() async throws {
        let id = try await events.create(draft(), details: EventDetailsDraft())
        var changed = draft(freq: .weekly)
        changed.byWeekday = .workdays
        changed.assigneeId = "bob"
        changed.reminders = []
        let loaded = try await load(id, on: tuesday).details

        try await events.save(id, on: tuesday, changed, details: loaded, loaded: loaded, scope: .series)

        let rule = try #require(try await RuleRepository(database).get(id))
        #expect(rule.freq == .weekly)
        #expect(rule.byWeekday == .workdays)
        #expect(rule.assigneeId == nil)
        #expect(try await ReminderRepository(database).list(forRule: id).isEmpty)
    }

    @Test func writesADayNoteOnlyWhenItChanged() async throws {
        let id = try await events.create(draft(), details: EventDetailsDraft())
        let loaded = try await load(id, on: tuesday).details
        try await events.save(id, on: tuesday, draft(), details: loaded, loaded: loaded, scope: .series)
        #expect(try await database.reader.read { try OverrideRepository.active().fetchCount($0) } == 0)

        var details = loaded
        details.scope = .day
        details.day = DetailsLayer(notes: "Just today", checklist: [ChecklistDraft(text: "Only Tuesday")])
        try await events.save(id, on: tuesday, draft(), details: details, loaded: loaded, scope: .series)

        let edit = try await load(id, on: tuesday)
        #expect(edit.details.scope == .day)
        #expect(edit.details.day.notes == "Just today")
        #expect(edit.details.day.checklist.map(\.text) == ["Only Tuesday"])
        #expect(try await load(id, on: monday).details.day.checklist.isEmpty)
    }

    @Test func removesOneDayOrTheWholeSeries() async throws {
        let id = try await events.create(draft(), details: EventDetailsDraft())
        try await events.remove(id, on: tuesday, scope: .occurrence)
        let day = try await database.reader.read { try EventSnapshot.fetch($0, ruleId: id) }
        #expect(day.occurrence(on: tuesday) == nil)
        #expect(day.occurrence(on: monday) != nil)

        try await events.remove(id, on: tuesday, scope: .series)
        #expect(try await events.load(id, on: monday) == nil)
    }

    @Test func copiesAPersonalActivityIntoTheGroupOfAGroupEvent() async throws {
        try await database.writer.write { db in _ = try db.savePending(activity()) }
        var shared = draft()
        shared.groupId = "g1"
        shared.assigneeId = "bob"
        let id = try await events.create(shared, details: EventDetailsDraft())
        let rule = try #require(try await RuleRepository(database).get(id))
        #expect(rule.activityId != "a1")
        #expect(rule.assigneeId == "bob")
    }
}
