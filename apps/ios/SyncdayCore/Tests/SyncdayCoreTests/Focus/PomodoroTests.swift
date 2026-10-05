import Foundation
import Testing
@testable import SyncdayCore

private let minute: TimeInterval = 60
private let config = FocusConfig(focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 2)

private func at(_ minutes: Double) -> Date {
    Date(timeIntervalSince1970: minutes * minute)
}

struct PomodoroTests {
    @Test func laysOutFocusAndBreaksWithALongBreakToFinish() {
        #expect(config.steps.map { "\($0.phase.rawValue):\($0.minutes)" } == [
            "focus:25", "break:5", "focus:25", "longBreak:15",
        ])
        #expect(FocusConfig.default.steps.count == 8)
    }

    @Test func movesOnByItselfWhenAStepRunsOut() {
        let state = FocusState.start(config, now: at(0)).advanced(now: at(27))
        #expect(state.currentStep.phase == .break)
        #expect(state.remaining(now: at(27)) == 3 * minute)
    }

    @Test func holdsTheClockWhilePaused() {
        let paused = FocusState.start(config, now: at(0)).paused(now: at(10))
        #expect(paused.advanced(now: at(60)).step == 0)
        let resumed = paused.resumed(now: at(60))
        #expect(resumed.remaining(now: at(60)) == 15 * minute)
    }

    @Test func skipsToTheNextStepFromNow() {
        let skipped = FocusState.start(config, now: at(0)).skipped(now: at(5))
        #expect(skipped.currentStep.phase == .break)
        #expect(skipped.stepEndsAt == at(10))
    }

    @Test func finishesAfterTheLastStep() {
        let end = at(25 + 5 + 25 + 15)
        let state = FocusState.start(config, now: at(0)).advanced(now: end)
        #expect(state.isFinished(now: end))
        #expect(state.focusedMinutes(now: end) == 50)
    }

    @Test func countsPartOfAFocusStepThatWasStoppedEarly() {
        #expect(FocusState.start(config, now: at(0)).focusedMinutes(now: at(12.5)) == 12)
    }

    @Test func formatsACountdown() {
        #expect(formatClock(25 * minute) == "25:00")
        #expect(formatClock(61.5) == "1:02")
    }
}

struct ContinuousFocusTests {
    @Test func isOneFocusStepWithNoBreaks() {
        #expect(FocusConfig.continuous(90).steps == [FocusStep(phase: .focus, minutes: 90, round: 1)])
        #expect(FocusConfig.continuous(90).isContinuous)
        #expect(!FocusConfig.default.isContinuous)
    }

    @Test func runsToItsEndAndFinishesThere() {
        let state = FocusState.start(.continuous(45), now: at(0))
        #expect(!state.advanced(now: at(44)).isFinished(now: at(44)))
        #expect(state.advanced(now: at(45)).isFinished(now: at(45)))
        #expect(state.focusedMinutes(now: at(30)) == 30)
    }

    @Test func neverAsksForLessThanAMinute() {
        #expect(FocusConfig.continuous(0.2).focusMin == 1)
    }
}

struct PlanFocusNotificationsTests {
    @Test func announcesTheNextTwoStepChanges() {
        let plan = planFocusNotifications(FocusState.start(config, now: at(0)), now: at(0))
        #expect(plan.map(\.title) == ["Focus done", "Break over"])
        #expect(plan.map { $0.fireAt.timeIntervalSince1970 / minute } == [25, 30])
    }

    @Test func announcesOnlyTheEndOfAContinuousSession() {
        let plan = planFocusNotifications(FocusState.start(.continuous(60), now: at(0)), now: at(0))
        #expect(plan.map(\.title) == ["Session complete"])
    }

    @Test func staysSilentWhilePaused() {
        let paused = FocusState.start(config, now: at(0)).paused(now: Date(timeIntervalSince1970: 0.001))
        #expect(planFocusNotifications(paused, now: Date(timeIntervalSince1970: 0.001)).isEmpty)
    }

    @Test func keysEachNotificationToTheSessionStartInMilliseconds() {
        let start = Date(timeIntervalSince1970: 1_787_554_500.123)
        let plan = planFocusNotifications(FocusState.start(config, now: start), now: start)
        #expect(plan.map(\.id) == ["focus:1787554500123:0", "focus:1787554500123:1"])
        #expect(plan.first?.data == ["focus": "1787554500123"])
        #expect(plan.first?.body == "Take a 5 min break.")
    }
}
