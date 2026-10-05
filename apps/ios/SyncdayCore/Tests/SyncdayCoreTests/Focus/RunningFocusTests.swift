import Foundation
import Testing
@testable import SyncdayCore

private let config = FocusConfig(focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4)

private func at(_ minutes: Double) -> Date {
    Date(timeIntervalSince1970: minutes * 60)
}

private func focus(_ state: FocusState) -> RunningFocus {
    RunningFocus(state: state, title: "Deep work", symbol: "laptopcomputer", color: .indigo, activityId: "a1", ruleId: "r1")
}

struct RunningFocusTests {
    @Test func labelsEachStepTheWayTheLockScreenShowsIt() {
        let start = FocusState.start(config, now: at(0))
        #expect(focus(start).stepLabel == "FOCUS · 1 OF 4")
        #expect(focus(start.advanced(now: at(26))).stepLabel == "BREAK")
        #expect(focus(start.advanced(now: at(30 * 3 + 25))).stepLabel == "LONG BREAK")
        #expect(focus(FocusState.start(.continuous(60), now: at(0))).stepLabel == "FOCUS")
    }

    @Test func swapsTheSymbolForACupOnABreak() {
        let start = FocusState.start(config, now: at(0))
        #expect(focus(start).stepSymbol == "laptopcomputer")
        #expect(focus(start.advanced(now: at(26))).stepSymbol == "cup.and.saucer.fill")
    }

    @Test func countsARoundDoneOnceItsBreakBegins() {
        let start = FocusState.start(config, now: at(0))
        #expect(focus(start).roundsDone == 0)
        #expect(focus(start.advanced(now: at(26))).roundsDone == 1)
        #expect(focus(start.advanced(now: at(31))).roundsDone == 1)
    }

    @Test func describesTheStepForTheLiveActivity() {
        let timer = focus(FocusState.start(config, now: at(0))).timer
        #expect(timer.startsAt == at(0))
        #expect(timer.endsAt == at(25))
        #expect(timer.pausedLabel == nil)
        #expect(timer.color == .indigo)
    }

    @Test func showsWhatIsLeftWhilePaused() {
        let paused = FocusState.start(config, now: at(0)).paused(now: at(10))
        #expect(focus(paused).timer.pausedLabel == "Paused · 15:00")
    }

    @Test func survivesARoundTripThroughJSON() throws {
        let running = focus(FocusState.start(config, now: at(0)).paused(now: at(3)))
        let decoded = try JSONDecoder().decode(RunningFocus.self, from: JSONEncoder().encode(running))
        #expect(decoded == running)
    }
}
