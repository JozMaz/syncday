import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct PlanningTests {
    let database = try! AppDatabase.inMemory()
    var rules: RuleRepository { RuleRepository(database) }

    private func activity(_ name: String, minutes: Int, sortOrder: Int, groupId: Id? = nil) async throws -> Activity {
        try await ActivityRepository(database).create(
            ActivityDraft(name: name, symbol: "star", color: .blue, defaultDurationMin: minutes, sortOrder: sortOrder, groupId: groupId)
        )
    }

    @Test func suggestsWhatUsuallyHappensAroundThenFromPersonalActivities() async throws {
        let read = try await activity("Read", minutes: 30, sortOrder: 0)
        let run = try await activity("Run", minutes: 90, sortOrder: 1)
        _ = try await activity("Club", minutes: 30, sortOrder: 2, groupId: "g1")
        _ = try await rules.create(RuleDraft(activityId: run.id, startMinute: 600, durationMin: 60, freq: .daily, startDate: "2026-09-25"))

        let gap = Gap(startMinute: 630, endMinute: 690)
        let result = try await database.reader.read { try GapSuggestions.fetch($0, on: "2026-10-02", gap: gap) }

        #expect(result.suggestions.map(\.activityId) == [run.id, read.id])
        #expect(result.suggestions.first?.durationMin == 60)
        #expect(result.suggestions.first?.timesAround == 7)
        #expect(Set(result.activities.keys) == [read.id, run.id])
    }

    @Test func unfinishedLeavesOutMarkedEvents() async throws {
        let open = try await rules.create(RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, startDate: "2026-10-01"))
        let done = try await rules.create(RuleDraft(activityId: "a1", startMinute: 660, durationMin: 60, startDate: "2026-10-01"))
        try await MarkRepository(database).mark(done.id, on: "2026-10-01", .done)

        let unfinished = try await database.reader.read { try UnfinishedQuery.fetch($0, on: "2026-10-01") }
        #expect(unfinished.map(\.ruleId) == [open.id])
    }

    @Test func carryOverMarksTheOriginalMissedAndPlacesACopyAfterNow() async throws {
        let rule = try await rules.create(
            RuleDraft(activityId: "a1", title: "Taxes", startMinute: 540, durationMin: 60, startDate: "2026-10-01", groupId: "g1")
        )
        _ = try await rules.create(RuleDraft(activityId: "a2", startMinute: 600, durationMin: 60, startDate: "2026-10-02"))

        let moved = try await PlanningRepository(database).carryOver(
            from: "2026-10-01", to: "2026-10-02", now: Moment(date: "2026-10-02", minute: 570)
        )

        #expect(moved == 1)
        let marks = indexMarks(try fetchAll(database, OccurrenceMark.self))
        #expect(markOf(marks, rule.id, "2026-10-01") == .skipped)
        let copy = try #require(try fetchAll(database, ScheduleRule.self).first { $0.startDate == "2026-10-02" && $0.title == "Taxes" })
        #expect(copy.startMinute == 660)
        #expect(copy.freq == .none)
        #expect(copy.groupId == nil)
    }

    @Test func carryOverLeavesTodaysUnfinishedEventsThatAreStillRunning() async throws {
        _ = try await rules.create(RuleDraft(activityId: "a1", startMinute: 540, durationMin: 120, startDate: "2026-10-02"))
        let moved = try await PlanningRepository(database).carryOver(
            from: "2026-10-02", to: "2026-10-03", now: Moment(date: "2026-10-02", minute: 600)
        )
        #expect(moved == 0)
    }

    @Test func responsesInARunLeaveOutOtherDays() async throws {
        let club = ClubRepository(database)
        for date: LocalDate in ["2026-09-30", "2026-10-01", "2026-10-02", "2026-10-03"] {
            try await club.answer("r1", on: date, groupId: "g1", .going, viewerId: "me")
        }
        let run = try await database.reader.read { try ClubQuery.responses($0, from: "2026-10-01", through: "2026-10-02") }
        #expect(Set(run.map(\.occurrenceDate)) == ["2026-10-01", "2026-10-02"])
    }
}
