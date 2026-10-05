import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct InsightsQueryTests {
    let database = try! AppDatabase.inMemory()
    let week = DateRange(.week, around: "2026-09-30")

    private func snapshot(today: LocalDate = "2026-09-30") async throws -> InsightsSnapshot {
        let week = week
        return try await database.reader.read { try InsightsSnapshot.fetch($0, in: week, today: today) }
    }

    @Test func addsUpPlannedTimePerActivityOverThePeriod() async throws {
        let activities = ActivityRepository(database)
        let run = try await activities.create(ActivityDraft(name: "Run", symbol: "figure.run", color: .green, defaultDurationMin: 30))
        let read = try await activities.create(ActivityDraft(name: "Read", symbol: "book", color: .blue, defaultDurationMin: 60))
        let rules = RuleRepository(database)
        _ = try await rules.create(RuleDraft(activityId: run.id, startMinute: 420, durationMin: 30, freq: .daily, startDate: "2026-09-01"))
        _ = try await rules.create(RuleDraft(activityId: read.id, startMinute: 1260, durationMin: 60, startDate: "2026-09-29"))

        let insights = try await snapshot()
        #expect(insights.summary.totalMinutes == 7 * 30 + 60)
        #expect(insights.summary.totals.map(\.activityId) == [run.id, read.id])
        #expect(insights.activities[run.id]?.name == "Run")
        #expect(insights.review.days.count == 7)
    }

    @Test func reviewsOnlyTheDaysReachedAndTheFocusInsideThePeriod() async throws {
        let rule = try await RuleRepository(database).create(
            RuleDraft(activityId: "a1", startMinute: 540, durationMin: 60, freq: .daily, startDate: "2026-09-01")
        )
        let marks = MarkRepository(database)
        try await marks.mark(rule.id, on: "2026-09-28", .done)
        try await marks.mark(rule.id, on: "2026-09-29", .skipped)
        let focus = FocusSessionRepository(database)
        for (date, minutes) in [("2026-09-27", 40), ("2026-09-29", 25)] {
            try await focus.record(FocusRecord(
                activityId: "a1", ruleId: rule.id, date: LocalDate(parsing: date)!, startedAt: "\(date)T09:00:00.000Z",
                minutes: minutes
            ))
        }

        let review = try await snapshot().review
        #expect(review.total == Completion(total: 3, done: 1, missed: 1))
        #expect(review.rate == 0.5)
        #expect(review.bestDay?.date == "2026-09-28")
        #expect(review.focusMinutes == 25)
    }
}
