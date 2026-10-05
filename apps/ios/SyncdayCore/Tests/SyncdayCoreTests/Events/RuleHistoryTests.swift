import Testing
@testable import SyncdayCore

struct RuleHistoryTests {
    /// Today's occurrence is still running, so it has not entered the history yet.
    private let now = Moment(date: "2026-09-10", minute: 570)

    @Test func hasNoHistoryForAOneOff() {
        #expect(ruleHistory(makeRule(id: "r1"), [], [:], now) == nil)
    }

    @Test func keepsTheLastDozenOfADailyRule() throws {
        let rule = makeRule(id: "r1", freq: .daily, startDate: "2026-01-01")
        let marks: MarkIndex = [overrideKey("r1", "2026-09-09"): .done, overrideKey("r1", "2026-09-08"): .done]
        let history = try #require(ruleHistory(rule, [], marks, now))
        #expect(history.entries.count == 12)
        #expect(history.entries.last?.date == "2026-09-09")
        #expect(history.streak == 2)
    }

    @Test func leavesOutCancelledDaysAndOtherRules() throws {
        let rule = makeRule(id: "r1", freq: .daily, startDate: "2026-09-07")
        let cancelled = makeOverride(ruleId: "r1", occurrenceDate: "2026-09-08", status: .cancelled)
        let history = try #require(ruleHistory(rule, [cancelled], [:], now))
        #expect(history.entries.map(\.date) == ["2026-09-07", "2026-09-09"])
    }
}
