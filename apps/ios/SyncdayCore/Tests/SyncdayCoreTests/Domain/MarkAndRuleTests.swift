import Testing
@testable import SyncdayCore

private func mark(
    id: Id = "mark-1", ruleId: Id = "rule-1", outcome: MarkOutcome = .done,
    updatedAt: Timestamp = "", deletedAt: Timestamp? = nil
) -> OccurrenceMark {
    OccurrenceMark(
        id: id, ruleId: ruleId, occurrenceDate: "2026-09-29", outcome: outcome,
        createdAt: "", updatedAt: updatedAt, deletedAt: deletedAt
    )
}

struct IndexMarksTests {
    @Test func findsTheOutcomeForAnOccurrence() {
        let index = indexMarks([mark(), mark(ruleId: "rule-2", outcome: .skipped)])
        #expect(markOf(index, "rule-1", "2026-09-29") == .done)
        #expect(markOf(index, "rule-2", "2026-09-29") == .skipped)
        #expect(markOf(index, "rule-1", "2026-09-30") == nil)
    }

    @Test func letsTheNewerOfTwoMarksWin() {
        let index = indexMarks([
            mark(id: "a", outcome: .done, updatedAt: "2026-09-29T09:00:00Z"),
            mark(id: "b", outcome: .skipped, updatedAt: "2026-09-29T10:00:00Z"),
        ])
        #expect(markOf(index, "rule-1", "2026-09-29") == .skipped)
    }

    @Test func ignoresTombstonedMarks() {
        #expect(markOf(indexMarks([mark(deletedAt: "2026-09-29T10:00:00Z")]), "rule-1", "2026-09-29") == nil)
    }
}

struct DetailsScopeTests {
    @Test func keepsAOneOffEventsDetailsOnTheEvent() {
        #expect(makeRule(freq: .none, detailScope: .day).detailsScope(on: "2026-08-24") == nil)
    }

    @Test func sharesDetailsAcrossEveryRepeat() {
        #expect(makeRule(freq: .weekly, detailScope: .series).detailsScope(on: "2026-08-24") == nil)
    }

    @Test func scopesDetailsToTheDayWhenAsked() {
        #expect(makeRule(freq: .weekly, detailScope: .day).detailsScope(on: "2026-08-24") == "2026-08-24")
    }
}
