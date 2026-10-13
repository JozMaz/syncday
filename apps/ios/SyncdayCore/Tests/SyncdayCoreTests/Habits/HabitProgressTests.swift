import Foundation
import Testing
@testable import SyncdayCore

struct DailyTotalsTests {
    @Test func addsUpLogsPerDayAndSkipsUndoneOnes() {
        let totals = dailyTotals(
            [
                makeLog(amount: 250),
                makeLog(amount: 500),
                makeLog(amount: 250, deletedAt: "x"),
                makeLog(date: "2026-09-28", amount: 250),
                makeLog(habitId: "other", amount: 999),
            ],
            "water"
        )
        #expect(totals["2026-09-29"] == 750)
        #expect(totals["2026-09-28"] == 250)
    }

    @Test func capsProgressAtTheGoal() {
        let habit = makeHabit()
        #expect(progressOf(habit, 1000) == 0.5)
        #expect(progressOf(habit, 3000) == 1)
        #expect(isGoalMet(habit, 2000))
    }

    @Test func findsTheLatestLogOfTheDay() {
        let logs = [makeLog(minute: 600), makeLog(minute: 720), makeLog(minute: 800, deletedAt: "x")]
        #expect(lastLogMinute(logs, "water", "2026-09-29") == 720)
        #expect(lastLogMinute(logs, "water", "2026-09-30") == nil)
    }
}

struct StreakTests {
    private let habit = makeHabit(target: 1000)
    private let totals: DailyTotals = [
        "2026-09-24": 1000,
        "2026-09-25": 1000,
        "2026-09-26": 200,
        "2026-09-27": 1000,
        "2026-09-28": 1200,
    ]

    @Test func countsBackFromYesterdayWhileTodayIsStillGoing() {
        #expect(currentStreak(habit, totals, "2026-09-29") == 2)
    }

    @Test func includesTodayOnceMet() {
        var withToday = totals
        withToday["2026-09-29"] = 1000
        #expect(currentStreak(habit, withToday, "2026-09-29") == 3)
    }

    @Test func isZeroAfterAMissedYesterday() {
        #expect(currentStreak(habit, totals, "2026-09-30") == 0)
    }

    @Test func remembersTheLongestRun() {
        #expect(bestStreak(habit, totals) == 2)
    }
}

struct HabitFormattingTests {
    @Test func switchesMillilitresToLitresFromALitreUp() {
        #expect(formatAmount(250, .ml) == "250 ml")
        #expect(formatAmount(2000, .ml) == "2 L")
        #expect(formatAmount(1250, .ml, locale: Locale(identifier: "en_US")) == "1.25 L")
        #expect(formatStep(250, .ml) == "+250 ml")
    }

    @Test func writesLitresWithTheLocalesDecimalComma() {
        #expect(formatAmount(1500, .ml, locale: Locale(identifier: "cs_CZ")) == "1,5 L")
        #expect(formatAmount(1500, .ml, locale: Locale(identifier: "pl_PL")) == "1,5 L")
    }
}
