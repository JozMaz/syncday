import Testing
@testable import SyncdayCore

struct RepeatChoiceTests {
    @Test func foldsDailyAndWeeklyIntoOneMode() {
        #expect(RepeatMode(.none) == .once)
        #expect(RepeatMode(.daily) == .days)
        #expect(RepeatMode(.weekly) == .days)
        #expect(RepeatMode(.monthly) == .monthly)
    }

    @Test func storesEveryDayAsDailyAndFewerAsWeekly() {
        #expect(RepeatChoice.days(.all) == RepeatChoice(freq: .daily))
        #expect(RepeatChoice.days(.workdays) == RepeatChoice(freq: .weekly, byWeekday: .workdays))
    }

    @Test func switchingToRepeatsStartsFromEveryDay() {
        #expect(RepeatChoice.mode(.days) == RepeatChoice(freq: .daily))
        #expect(RepeatChoice.mode(.once) == RepeatChoice(freq: .none))
        #expect(RepeatChoice.mode(.monthly) == RepeatChoice(freq: .monthly))
    }

    @Test func showsTheDaysTheRuleFallsOn() {
        let monday: LocalDate = "2026-08-24"
        #expect(RepeatChoice(freq: .daily).days(startingOn: monday) == .all)
        #expect(RepeatChoice(freq: .weekly, byWeekday: .weekend).days(startingOn: monday) == .weekend)
        #expect(RepeatChoice(freq: .weekly).days(startingOn: monday) == WeekdayMask(.monday))
    }
}
