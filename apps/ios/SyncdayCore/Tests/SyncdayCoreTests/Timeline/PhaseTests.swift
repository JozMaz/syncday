import Testing
@testable import SyncdayCore

private func occurrence(_ date: LocalDate, _ startMinute: Minutes, _ durationMin: Int) -> Occurrence {
    Occurrence(key: "k", ruleId: "r", activityId: "a", date: date, startMinute: startMinute, durationMin: durationMin)
}

struct PhaseOfTests {
    let now = Moment(date: "2026-09-10", minute: 600)

    @Test func countsDownToALaterStartAcrossDaysToo() {
        #expect(phaseOf(occurrence("2026-09-10", 660, 30), now) == .upcoming(minutesUntil: 60))
        #expect(phaseOf(occurrence("2026-09-11", 600, 30), now) == .upcoming(minutesUntil: 1440))
    }

    @Test func reportsProgressWhileRunningIncludingPastMidnight() {
        #expect(phaseOf(occurrence("2026-09-10", 570, 60), now) == .running(minutesLeft: 30, progress: 0.5))
        guard case .running = phaseOf(occurrence("2026-09-09", 1380, 720), now) else {
            Issue.record("expected running")
            return
        }
    }

    @Test func saysHowLongAgoItEnded() {
        #expect(phaseOf(occurrence("2026-09-10", 480, 60), now) == .ended(minutesAgo: 60))
    }
}
