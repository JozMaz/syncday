import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct DayTemplateRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var templates: DayTemplateRepository { DayTemplateRepository(database) }
    var rules: RuleRepository { RuleRepository(database) }

    private func activity(_ name: String, groupId: Id? = nil) async throws -> Activity {
        try await ActivityRepository(database).create(
            ActivityDraft(name: name, symbol: "star", color: .blue, defaultDurationMin: 30, sortOrder: 0, groupId: groupId)
        )
    }

    private func plansOn(_ date: LocalDate) async throws -> [Occurrence] {
        try await database.reader.read { db in
            expandDay(try RuleRepository.active().fetchAll(db), try OverrideRepository.active().fetchAll(db), on: date)
        }
    }

    @Test func savesTheChosenPlansAndRoundTripsThroughTheDatabase() async throws {
        let work = try await activity("Work")
        let gym = try await activity("Gym")
        let morning = try await rules.create(RuleDraft(activityId: work.id, title: "Deep work", startMinute: 540, durationMin: 180, startDate: "2026-10-13"))
        let evening = try await rules.create(RuleDraft(activityId: gym.id, startMinute: 1080, durationMin: 60, freq: .daily, startDate: "2026-10-01"))
        _ = try await rules.create(RuleDraft(activityId: gym.id, startMinute: 1200, durationMin: 30, startDate: "2026-10-13"))

        let saved = try #require(try await templates.save(name: "Workday", from: "2026-10-13", including: [morning.id, evening.id]))
        let stored = try await database.reader.read { try DayTemplateRepository.active().fetchAll($0) }

        #expect(stored == [saved])
        #expect(stored.first?.items.map(\.title) == ["Deep work", nil])
        #expect(stored.first?.items.map(\.startMinute) == [540, 1080])
        #expect(try syncStatusOf(database, "dayTemplates", saved.id) == "pending")
    }

    @Test func savingADayWithNothingChosenSavesNothing() async throws {
        #expect(try await templates.save(name: "Empty", from: "2026-10-13", including: []) == nil)
        #expect(try await database.reader.read { try DayTemplateRepository.active().fetchCount($0) } == 0)
    }

    @Test func applyingAddsOneOffPlansAndLeavesOutWhatNoLongerFits() async throws {
        let work = try await activity("Work")
        let club = try await activity("Training", groupId: "club")
        let template = DayTemplate(
            id: "t1", name: "Workday",
            items: [
                DayTemplateItem(activityId: work.id, title: "Deep work", startMinute: 540, durationMin: 180),
                DayTemplateItem(activityId: work.id, startMinute: 900, durationMin: 60, groupId: "oldTeam"),
                DayTemplateItem(activityId: club.id, startMinute: 1080, durationMin: 90, groupId: "club"),
                DayTemplateItem(activityId: "gone", startMinute: 1200, durationMin: 30),
            ],
            createdAt: "", updatedAt: ""
        )

        let applied = try await templates.apply(template, to: "2026-10-20", writableGroups: [])
        #expect(applied == TemplateApplied(added: 2, skipped: 2))

        let plans = try await plansOn("2026-10-20")
        #expect(plans.map(\.startMinute).sorted() == [540, 900])
        #expect(plans.allSatisfy { $0.groupId == nil })
        #expect(try await plansOn("2026-10-21").isEmpty)

        let withClub = try await templates.apply(template, to: "2026-10-22", writableGroups: ["club"])
        #expect(withClub == TemplateApplied(added: 3, skipped: 1))
        #expect(try await plansOn("2026-10-22").first { $0.startMinute == 1080 }?.groupId == "club")
    }

    @Test func renamesAndDeletes() async throws {
        let work = try await activity("Work")
        let rule = try await rules.create(RuleDraft(activityId: work.id, startMinute: 540, durationMin: 60, startDate: "2026-10-13"))
        let saved = try #require(try await templates.save(name: "Workday", from: "2026-10-13", including: [rule.id]))

        try await templates.rename(saved.id, to: "Office day")
        #expect(try await database.reader.read { try DayTemplateRepository.active().fetchAll($0) }.map(\.name) == ["Office day"])
        try await templates.delete(saved.id)
        #expect(try await database.reader.read { try DayTemplateRepository.active().fetchCount($0) } == 0)
    }
}
