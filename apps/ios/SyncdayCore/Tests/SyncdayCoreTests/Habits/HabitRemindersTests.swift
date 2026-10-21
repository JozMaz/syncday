import Foundation
import Testing
@testable import SyncdayCore

private let tz = TimeZone(identifier: "Europe/Prague")!
private let quietOff = QuietHours(enabled: false, fromMinute: 1320, toMinute: 480)

private func at(_ date: LocalDate, _ minute: Minutes) -> Date {
    toInstant(date, minute, in: tz)
}

private func minutes(_ plan: [PlannedNotification], _ date: LocalDate) -> [Minutes] {
    plan
        .filter { $0.fireAt < at(date, 1440) && $0.fireAt >= at(date, 0) }
        .map { minuteOfDay(in: tz, now: $0.fireAt) }
}

private func plan(
    habits: [Habit] = [makeHabit()], logs: [HabitLog] = [], now: Date = at("2026-09-29", 420),
    quietHours: QuietHours = quietOff, horizonHours: Int? = nil
) -> [PlannedNotification] {
    planHabitReminders(HabitReminderInput(
        habits: habits, logs: logs, now: now, timeZone: tz, quietHours: quietHours,
        horizonHours: horizonHours
    ))
}

struct PlanHabitRemindersTests {
    @Test func firesThroughTheWindowOnAFixedStepWhenNothingIsLogged() {
        #expect(minutes(plan(), "2026-09-29") == [480, 570, 660, 750, 840, 930, 1020, 1110, 1200])
    }

    @Test func eachHabitKeepsItsOwnLatestNudge() {
        let water = makeHabit()
        #expect(plan(habits: [water]).allSatisfy { $0.slot == habitSlot(water.id) })
    }

    @Test func pacesTodayOffTheLastLog() {
        let logs = [makeLog(minute: 615)]
        let today = minutes(plan(logs: logs, now: at("2026-09-29", 620)), "2026-09-29")
        #expect(today.first == 705)
    }

    @Test func goesQuietForTheRestOfTodayOnceTheGoalIsMet() {
        let logs = [makeLog(amount: 2000, minute: 600)]
        let result = plan(logs: logs, now: at("2026-09-29", 620))
        #expect(minutes(result, "2026-09-29") == [])
        #expect(minutes(result, "2026-09-30").count > 0)
    }

    @Test func neverPlansPastTheHorizon() {
        let result = plan(horizonHours: 12)
        let limit = at("2026-09-29", 420).addingTimeInterval(12 * 3600)
        #expect(result.allSatisfy { $0.fireAt <= limit })
    }

    @Test func respectsQuietHours() {
        let quietHours = QuietHours(enabled: true, fromMinute: 720, toMinute: 900)
        let today = minutes(plan(quietHours: quietHours), "2026-09-29")
        #expect(!today.contains { $0 >= 720 && $0 < 900 })
    }

    @Test func skipsHabitsWithoutRemindersOrThatAreArchived() {
        #expect(plan(habits: [makeHabit(remindEveryMin: nil)]) == [])
        #expect(plan(habits: [makeHabit(isArchived: true)]) == [])
    }

    @Test func carriesALogActionSizedToTheGlass() {
        let first = plan().first
        #expect(first?.categoryId == habitCategoryId(makeHabit()))
        #expect(first?.data == ["habitId": "water", "amount": "250"])
    }

    @Test func staysQuietOnDaysTheHabitIsNotSetFor() {
        // 2026-09-29 is a Tuesday and 2026-09-30 a Wednesday.
        let tuesdays = makeHabit(byWeekday: WeekdayMask(.tuesday))
        let planned = plan(habits: [tuesdays])
        #expect(minutes(planned, "2026-09-29").count > 0)
        #expect(minutes(planned, "2026-09-30") == [])
    }
}
