import Testing
@testable import SyncdayCore

private func answer(
    _ authorId: Id?, _ value: RsvpAnswer, _ updatedAt: Timestamp = "2026-09-29T10:00:00Z"
) -> EventResponse {
    EventResponse(
        id: "\(authorId ?? "null")-\(updatedAt)", ruleId: "practice", occurrenceDate: "2026-10-01",
        answer: value, groupId: "club", authorId: authorId,
        createdAt: updatedAt, updatedAt: updatedAt, deletedAt: nil
    )
}

struct SummarizeRsvpTests {
    @Test func groupsPeopleByTheirLatestAnswer() {
        let (summary, mine) = summarizeRsvp(
            [
                answer("anna", .going),
                answer("petr", .maybe),
                answer("petr", .no, "2026-09-29T11:00:00Z"),
                answer(nil, .going),
            ],
            ruleId: "practice", date: "2026-10-01", viewerId: "me"
        )
        #expect(summary == RsvpSummary(going: ["anna", "me"], maybe: [], no: ["petr"]))
        #expect(mine == .going)
    }

    @Test func ignoresOtherDays() {
        let result = summarizeRsvp([answer("anna", .going)], ruleId: "practice", date: "2026-10-08", viewerId: "me")
        #expect(result.summary.going == [])
    }
}
