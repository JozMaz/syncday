import Testing
@testable import SyncdayCore

struct CompletionTests {
    @Test func countsDoneAndMissedOccurrences() {
        let segments = [
            makeSegment(ruleId: "a", occurrenceDate: "2026-09-29"),
            makeSegment(ruleId: "b", occurrenceDate: "2026-09-29"),
            makeSegment(ruleId: "c", occurrenceDate: "2026-09-29"),
        ]
        let result = completionOf(segments, ["a:2026-09-29": .done, "b:2026-09-29": .skipped])
        #expect(result == Completion(total: 3, done: 1, missed: 1))
        #expect(isDayComplete(result) == false)
    }

    @Test func countsABlockSplitAcrossMidnightOnce() {
        let segments = [
            makeSegment(occurrenceKey: "k", ruleId: "a", occurrenceDate: "2026-09-28"),
            makeSegment(occurrenceKey: "k", ruleId: "a", occurrenceDate: "2026-09-28"),
        ]
        #expect(completionOf(segments, ["a:2026-09-28": .done]).total == 1)
    }

    @Test func callsADayCompleteOnlyWhenEverythingIsSettledAndSomethingGotDone() {
        #expect(isDayComplete(Completion(total: 2, done: 1, missed: 1)))
        #expect(!isDayComplete(Completion(total: 2, done: 0, missed: 2)))
        #expect(!isDayComplete(Completion(total: 0, done: 0, missed: 0)))
    }
}
