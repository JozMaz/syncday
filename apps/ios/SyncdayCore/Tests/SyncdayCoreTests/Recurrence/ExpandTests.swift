import Testing
@testable import SyncdayCore

private func range(_ from: LocalDate, _ to: LocalDate) -> DateRange {
    DateRange(from: from, to: to)
}

struct ExpandRulesTests {
    @Test func materialisesAOneOffOnlyOnItsDate() {
        let found = expandRules([makeRule(startDate: "2026-08-24")], [], in: range("2026-08-20", "2026-08-30"))
        #expect(found.map(\.date) == ["2026-08-24"])
    }

    @Test func repeatsDailyAndRespectsUntilDate() {
        let rule = makeRule(freq: .daily, startDate: "2026-08-24", untilDate: "2026-08-26")
        let found = expandRules([rule], [], in: range("2026-08-24", "2026-08-31"))
        #expect(found.map(\.date) == ["2026-08-24", "2026-08-25", "2026-08-26"])
    }

    @Test func honoursADailyInterval() {
        let rule = makeRule(freq: .daily, interval: 3, startDate: "2026-08-24")
        let found = expandRules([rule], [], in: range("2026-08-24", "2026-09-02"))
        #expect(found.map(\.date) == ["2026-08-24", "2026-08-27", "2026-08-30", "2026-09-02"])
    }

    @Test func firesWeeklyOnSelectedWeekdaysOnly() {
        let rule = makeRule(freq: .weekly, byWeekday: .workdays, startDate: "2026-08-24")
        let found = expandRules([rule], [], in: range("2026-08-24", "2026-08-30"))
        #expect(found.map(\.date) == ["2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28"])
    }

    @Test func anchorsATwoWeekIntervalToWholeIsoWeeks() {
        let rule = makeRule(freq: .weekly, interval: 2, byWeekday: WeekdayMask(.monday), startDate: "2026-08-24")
        let found = expandRules([rule], [], in: range("2026-08-24", "2026-09-30"))
        #expect(found.map(\.date) == ["2026-08-24", "2026-09-07", "2026-09-21"])
    }

    @Test func skipsMonthsWithoutA31st() {
        let rule = makeRule(freq: .monthly, byMonthDay: 31, startDate: "2026-01-31")
        let found = expandRules([rule], [], in: range("2026-01-01", "2026-06-30"))
        #expect(found.map(\.date) == ["2026-01-31", "2026-03-31", "2026-05-31"])
    }

    @Test func keepsTheWallClockStartAcrossDaylightSaving() {
        let rule = makeRule(startMinute: 540, freq: .daily, startDate: "2026-03-27")
        let found = expandRules([rule], [], in: range("2026-03-27", "2026-03-30"))
        #expect(found.count == 4)
        #expect(found.allSatisfy { $0.startMinute == 540 })
    }

    @Test func ignoresSoftDeletedRules() {
        let rule = makeRule(freq: .daily, deletedAt: "2026-08-25T00:00:00.000Z")
        #expect(expandRules([rule], [], in: range("2026-08-24", "2026-08-30")).isEmpty)
    }

    @Test func sortsByDateThenStartTime() {
        let evening = makeRule(id: "rule-evening", startMinute: 1200, freq: .daily)
        let morning = makeRule(id: "rule-morning", startMinute: 420, freq: .daily)
        let found = expandRules([evening, morning], [], in: range("2026-08-24", "2026-08-25"))
        #expect(found.map(\.startMinute) == [420, 1200, 420, 1200])
    }
}

struct OverrideTests {
    @Test func removesACancelledOccurrence() {
        let rule = makeRule(id: "rule-1", freq: .daily)
        let override = makeOverride(ruleId: "rule-1", occurrenceDate: "2026-08-26", status: .cancelled)
        let found = expandRules([rule], [override], in: range("2026-08-24", "2026-08-27"))
        #expect(found.map(\.date) == ["2026-08-24", "2026-08-25", "2026-08-27"])
    }

    @Test func reshapesOnlyTheOverriddenDay() {
        let rule = makeRule(id: "rule-1", startMinute: 1320, durationMin: 600, freq: .daily)
        let override = makeOverride(ruleId: "rule-1", occurrenceDate: "2026-08-25", startMinute: 1320, durationMin: 420)
        let found = expandRules([rule], [override], in: range("2026-08-24", "2026-08-26"))
        #expect(found.map(\.durationMin) == [600, 420, 600])
        #expect(found.map(\.isOverridden) == [false, true, false])
    }

    @Test func canSwapTheActivityForASingleDay() {
        let rule = makeRule(id: "rule-1", activityId: "activity-work", freq: .daily)
        let override = makeOverride(ruleId: "rule-1", occurrenceDate: "2026-08-25", activityId: "activity-gym")
        #expect(expandDay([rule], [override], on: "2026-08-25").first?.activityId == "activity-gym")
    }

    @Test func ignoresSoftDeletedOverrides() {
        let rule = makeRule(id: "rule-1", freq: .daily)
        let override = makeOverride(
            ruleId: "rule-1", occurrenceDate: "2026-08-25", status: .cancelled, deletedAt: "2026-08-25T10:00:00.000Z"
        )
        #expect(expandDay([rule], [override], on: "2026-08-25").count == 1)
    }
}

struct MidnightSpanTests {
    let sleep = makeRule(id: "rule-sleep", startMinute: 1320, durationMin: 600, freq: .daily, startDate: "2026-08-20")

    @Test func reachesBackToThePreviousDaysBlock() {
        #expect(expandDay([sleep], [], on: "2026-08-25").map(\.date) == ["2026-08-24", "2026-08-25"])
    }

    @Test func doesNotReachBackFurtherThanTheLongestBlock() {
        let short = makeRule(startMinute: 540, durationMin: 60, freq: .daily)
        #expect(expandDay([short], [], on: "2026-08-25").map(\.date) == ["2026-08-25"])
    }
}

struct ExpandPriorityTests {
    let day: LocalDate = "2026-08-24"

    @Test func takesTheRulePriority() {
        #expect(expandDay([makeRule(id: "r", priority: .high)], [], on: day).first?.priority == .high)
    }

    @Test func letsAnOverrideRaiseOrClearItForOneDay() {
        let rule = makeRule(id: "r", priority: .high)
        let cleared = makeOverride(ruleId: "r", occurrenceDate: day, priority: Priority.none)
        #expect(expandDay([rule], [cleared], on: day).first?.priority == Priority.none)
        let inherited = makeOverride(ruleId: "r", occurrenceDate: day, title: "x")
        #expect(expandDay([rule], [inherited], on: day).first?.priority == .high)
    }
}
