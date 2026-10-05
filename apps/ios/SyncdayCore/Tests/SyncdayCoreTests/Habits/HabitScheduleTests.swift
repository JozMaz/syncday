import Testing
@testable import SyncdayCore

// 2026-09-21 is a Monday.
private let mwf = makeHabit(target: 1, byWeekday: WeekdayMask(.monday, .wednesday, .friday))

private func met(_ dates: LocalDate...) -> DailyTotals {
    Dictionary(uniqueKeysWithValues: dates.map { ($0, 1) })
}

struct IsHabitDueTests {
    @Test func isDueEveryDayWithoutAMaskOrWithAnEmptyOne() {
        #expect(isHabitDue(makeHabit(byWeekday: nil), "2026-09-22"))
        #expect(isHabitDue(makeHabit(byWeekday: WeekdayMask(rawValue: 0)), "2026-09-22"))
    }

    @Test func followsTheChosenWeekdays() {
        #expect(isHabitDue(mwf, "2026-09-21"))
        #expect(!isHabitDue(mwf, "2026-09-22"))
    }
}

struct StreaksOnChosenDaysTests {
    @Test func passesOverTheDaysAHabitIsNotSetFor() {
        let totals = met("2026-09-21", "2026-09-23", "2026-09-25", "2026-09-28")
        #expect(currentStreak(mwf, totals, "2026-09-29") == 4)
        #expect(bestStreak(mwf, totals) == 4)
    }

    @Test func stillBreaksAtADueDayThatWasMissed() {
        let totals = met("2026-09-21", "2026-09-25", "2026-09-28")
        #expect(currentStreak(mwf, totals, "2026-09-29") == 2)
        #expect(bestStreak(mwf, totals) == 2)
    }

    @Test func doesNotCountADayItWasNotSetFor() {
        #expect(currentStreak(mwf, met("2026-09-22"), "2026-09-22") == 0)
    }
}
