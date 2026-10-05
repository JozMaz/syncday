import Testing
@testable import SyncdayCore

struct TransitionsTests {
    private func segment(_ date: LocalDate, _ start: Minutes, _ end: Minutes) -> DaySegment {
        DaySegment(
            key: "\(date)-\(start)", occurrenceKey: "\(date)-\(start)", ruleId: "r", activityId: "a", date: date,
            occurrenceDate: date, startMinute: start, endMinute: end, priority: .none
        )
    }

    @Test func startsNowAndStopsAtEveryEdgeAheadWithinADay() {
        let moment = Moment(date: "2026-10-02", minute: 600)
        let segments = [
            segment("2026-10-02", 540, 660),
            segment("2026-10-02", 720, 780),
            segment("2026-10-03", 480, 540),
            segment("2026-10-03", 660, 700),
        ]
        #expect(timelineTransitions(segments, moment) == [600, 660, 720, 780, 1920, 1980])
    }

    @Test func keepsToTheLimit() {
        let moment = Moment(date: "2026-10-02", minute: 0)
        let segments = (0..<30).map { segment("2026-10-02", $0 * 40, $0 * 40 + 20) }
        #expect(timelineTransitions(segments, moment, limit: 5).count == 5)
    }
}
