import Foundation
import Testing
@testable import SyncdayCore

private func occurrence(_ activityId: String, _ startMinute: Minutes) -> Occurrence {
    Occurrence(
        key: "\(activityId):\(startMinute)", ruleId: "r", activityId: activityId, date: "2026-09-20",
        startMinute: startMinute, durationMin: 60, title: nil, notes: nil, priority: .none,
        isOverridden: false, groupId: nil, authorId: nil, assigneeId: nil
    )
}

struct SuggestForGapTests {
    let gym = makeActivity(id: "gym", defaultDurationMin: 90, sortOrder: 2)
    let read = makeActivity(id: "read", defaultDurationMin: 30, sortOrder: 1)
    let work = makeActivity(id: "work", defaultDurationMin: 60, sortOrder: 0)

    @Test func putsWhatIsUsuallyDoneAroundThisTimeFirst() {
        let history = [occurrence("gym", 1080), occurrence("gym", 1100), occurrence("read", 600)]
        let result = suggestForGap(Gap(startMinute: 1050, endMinute: 1200), [work, read, gym], history)
        #expect(result.first?.activityId == "gym")
        #expect(result.first?.timesAround == 2)
        #expect(result.first?.durationMin == 90)
    }

    @Test func neverRunsPastTheGap() {
        let result = suggestForGap(Gap(startMinute: 600, endMinute: 645), [gym], [])
        #expect(result.first?.durationMin == 45)
    }

    @Test func fallsBackToTheActivityOrderAndSkipsTinyGaps() {
        #expect(suggestForGap(Gap(startMinute: 600, endMinute: 700), [gym, read, work], []).first?.activityId == "work")
        #expect(suggestForGap(Gap(startMinute: 600, endMinute: 610), [work], []) == [])
    }
}

struct RolloverTests {
    @Test func listsOnlyUnmarkedEventsThatStartedThatDay() {
        let segments = [
            makeSegment(ruleId: "a", occurrenceDate: "2026-09-28"),
            makeSegment(ruleId: "b", occurrenceDate: "2026-09-28"),
            makeSegment(ruleId: "c", occurrenceDate: "2026-09-27", continuesFromPrevDay: true),
        ]
        let marks: MarkIndex = ["a:2026-09-28": .done]
        #expect(unfinishedOn(segments, marks).map(\.ruleId) == ["b"])
    }

    @Test func givesEachCarriedEventTheEarliestFreeStretchAfterNowThatFits() {
        let items = [
            makeSegment(startMinute: 540, endMinute: 600),
            makeSegment(startMinute: 700, endMinute: 730),
        ]
        let target = [makeSegment(startMinute: 600, endMinute: 660)]
        let slots = planRollover(items, target, RolloverOptions(notBefore: 560))
        #expect(slots.map(\.startMinute) == [660, 560])
    }

    @Test func keepsTheOriginalTimeWhenNothingFits() {
        let items = [makeSegment(startMinute: 540, endMinute: 900)]
        let target = [makeSegment(startMinute: 480, endMinute: 1320)]
        #expect(planRollover(items, target).first?.startMinute == 540)
    }
}

struct PlanDigestsTests {
    let tz = TimeZone(identifier: "Europe/Prague")!
    let activities = ["activity-1": makeActivity(id: "activity-1", name: "Work")]
    let quietOff = QuietHours(enabled: false, fromMinute: 0, toMinute: 0)

    private func digests(
        briefingMinute: Minutes?, reviewMinute: Minutes? = nil, days: [LocalDate: [DaySegment]],
        marks: MarkIndex = [:], now: Date
    ) -> [PlannedNotification] {
        planDigests(DigestInput(
            briefingMinute: briefingMinute, reviewMinute: reviewMinute, days: days,
            activities: activities, marks: marks, quietHours: quietOff, now: now, timeZone: tz
        ))
    }

    @Test func briefsTheDayAheadAndSkipsAMomentAlreadyGone() {
        let days: [LocalDate: [DaySegment]] = [
            "2026-09-29": [makeSegment(startMinute: 540, priority: .high)],
            "2026-09-30": [],
        ]
        let result = digests(briefingMinute: 450, days: days, now: toInstant("2026-09-29", 420, in: tz))
        #expect(result.map(\.id) == ["digest:briefing:2026-09-29", "digest:briefing:2026-09-30"])
        #expect(result.first?.body == "1 plan today · first up: Work at 09:00 · 1 important.")

        let later = digests(briefingMinute: 450, days: days, now: toInstant("2026-09-29", 500, in: tz))
        #expect(later.map(\.id) == ["digest:briefing:2026-09-30"])
    }

    @Test func countsProgressInTheEveningReview() {
        let days: [LocalDate: [DaySegment]] = [
            "2026-09-29": [makeSegment(ruleId: "a"), makeSegment(ruleId: "b")],
        ]
        let review = digests(
            briefingMinute: nil, reviewMinute: 1260, days: days, marks: ["a:2026-08-24": .done],
            now: toInstant("2026-09-29", 600, in: tz)
        ).first
        #expect(review?.categoryId == "digest.review")
        #expect(review?.body.contains("of 2 done") == true)
    }
}
