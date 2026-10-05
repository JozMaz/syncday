import Testing
@testable import SyncdayCore

private func occurrence(_ date: LocalDate) -> Occurrence {
    Occurrence(key: "r1:\(date)", ruleId: "r1", activityId: "a1", date: date, startMinute: 540, durationMin: 60)
}

private func marks(_ entries: [LocalDate: MarkOutcome]) -> MarkIndex {
    Dictionary(uniqueKeysWithValues: entries.map { (overrideKey("r1", $0.key), $0.value) })
}

private let now = Moment(date: "2026-09-10", minute: 570)

struct HistoryTests {
    @Test func countsAnUnmarkedPastOccurrenceAsMissed() {
        let history = occurrenceHistory([occurrence("2026-09-08")], marks([:]), now)
        #expect(history.entries == [HistoryEntry(date: "2026-09-08", state: .missed)])
        #expect(history.doneRate == 0)
    }

    @Test func leavesOutOneStillRunningOrAheadUnlessItIsMarked() {
        let today = occurrence("2026-09-10")
        let tomorrow = occurrence("2026-09-11")
        #expect(occurrenceHistory([today, tomorrow], marks([:]), now).entries.isEmpty)
        #expect(
            occurrenceHistory([today], marks(["2026-09-10": .done]), now).entries
                == [HistoryEntry(date: "2026-09-10", state: .done)]
        )
    }

    @Test func keepsAStreakThroughASkipButEndsItAtAMiss() {
        let dates: [LocalDate] = ["2026-09-05", "2026-09-06", "2026-09-07", "2026-09-08", "2026-09-09"]
        let history = occurrenceHistory(
            dates.map(occurrence),
            marks(["2026-09-06": .done, "2026-09-07": .done, "2026-09-08": .skipped, "2026-09-09": .done]),
            now
        )
        #expect(history.streak == 3)
        #expect(history.doneRate == 0.75)
    }

    @Test func keepsOnlyTheMostRecentEntries() {
        let dates = (1...5).map { LocalDate(parsing: "2026-09-0\($0)")! }
        let history = occurrenceHistory(dates.map(occurrence), marks([:]), now, limit: 3)
        #expect(history.entries.map(\.date) == Array(dates.suffix(3)))
    }

    @Test func hasNoRateBeforeAnythingHasHappened() {
        #expect(occurrenceHistory([], marks([:]), now).doneRate == nil)
    }
}
