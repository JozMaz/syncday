import Foundation
import Testing
@testable import SyncdayCore

private let tz = TimeZone(identifier: "Europe/Prague")!
private let now = iso("2026-08-24T06:00:00Z")
private let work = makeActivity(id: "activity-work", name: "Work")
private let quietOff = QuietHours(enabled: false, fromMinute: 1320, toMinute: 480)

private func iso(_ value: String) -> Date {
    try! Date(value, strategy: .iso8601)
}

private func workOccurrences() -> [Occurrence] {
    let rule = makeRule(
        id: "rule-work", activityId: "activity-work", startMinute: 540, durationMin: 210,
        freq: .daily, startDate: "2026-08-24"
    )
    return expandRules([rule], [], in: DateRange(from: "2026-08-24", to: "2026-08-31"))
}

private func plan(
    occurrences: [Occurrence]? = nil, reminders: [Reminder] = [], activities: [Id: Activity]? = nil,
    defaultReminders: [DefaultReminder] = [DefaultReminder(anchor: .start, offsetMin: -5)],
    quietHours: QuietHours = quietOff, now planNow: Date = now, budget: Int? = nil
) -> [PlannedNotification] {
    planNotifications(PlanInput(
        occurrences: occurrences ?? workOccurrences(),
        reminders: reminders,
        activities: activities ?? [work.id: work],
        defaultReminders: defaultReminders,
        quietHours: quietHours,
        timeZone: tz,
        now: planNow,
        budget: budget
    ))
}

struct PlanNotificationsTests {
    @Test func firesTheConfiguredLeadTimeBeforeTheBlock() {
        let first = plan().first
        #expect(first?.fireAt == iso("2026-08-24T06:55:00Z"))
        #expect(first?.title == "Work")
        #expect(first?.body == "Starts in 5 min · 09:00")
    }

    @Test func dropsMomentsThatAlreadyPassed() {
        let later = plan(now: iso("2026-08-24T20:00:00Z"))
        #expect(later.first?.fireAt == iso("2026-08-25T06:55:00Z"))
    }

    @Test func prefersPerRuleRemindersOverTheGlobalDefault() {
        let reminders = [
            makeReminder(ruleId: "rule-work", anchor: .start, offsetMin: -30),
            makeReminder(ruleId: "rule-work", anchor: .end, offsetMin: 0),
        ]
        let result = plan(reminders: reminders)
        #expect(result[0].body == "Starts in 30 min · 09:00")
        #expect(result[1].body == "Ending now · 09:00")
    }

    @Test func ignoresDisabledAndDeletedReminders() {
        let reminders = [
            makeReminder(ruleId: "rule-work", offsetMin: -30, enabled: false),
            makeReminder(ruleId: "rule-work", offsetMin: -45, deletedAt: "2026-08-01T00:00:00Z"),
        ]
        #expect(plan(reminders: reminders).first?.body == "Starts in 5 min · 09:00")
    }

    @Test func skipsBlocksWhoseActivityWasDeleted() {
        let deleted = makeActivity(id: "activity-work", deletedAt: "2026-08-01T00:00:00.000Z")
        #expect(plan(activities: [deleted.id: deleted]).isEmpty)
    }

    @Test func suppressesRemindersInsideQuietHours() {
        #expect(plan(quietHours: QuietHours(enabled: true, fromMinute: 480, toMinute: 600)).isEmpty)
    }

    @Test func handlesAQuietWindowThatWrapsPastMidnight() {
        #expect(plan(quietHours: QuietHours(enabled: true, fromMinute: 1320, toMinute: 560)).isEmpty)
    }

    @Test func holdsTheWallClockLeadTimeAcrossADstChange() {
        let rule = makeRule(
            id: "rule-work", activityId: "activity-work", startMinute: 540, freq: .daily,
            startDate: "2026-10-24"
        )
        let result = planNotifications(PlanInput(
            occurrences: expandRules([rule], [], in: DateRange(from: "2026-10-24", to: "2026-10-26")),
            reminders: [],
            activities: [work.id: work],
            defaultReminders: [DefaultReminder(anchor: .start, offsetMin: -5)],
            quietHours: quietOff,
            timeZone: tz,
            now: iso("2026-10-24T00:00:00Z")
        ))
        #expect(result.map(\.fireAt) == [
            iso("2026-10-24T06:55:00Z"),
            iso("2026-10-25T07:55:00Z"),
            iso("2026-10-26T07:55:00Z"),
        ])
    }
}

struct EventMomentTests {
    private let lunch = makeActivity(id: "activity-lunch", name: "Lunch")

    private func day(reminders: [Reminder] = [], defaults: [DefaultReminder] = []) -> [PlannedNotification] {
        let rules = [
            makeRule(id: "rule-work", activityId: "activity-work", startMinute: 540, durationMin: 180, freq: .daily),
            makeRule(id: "rule-lunch", activityId: "activity-lunch", startMinute: 720, durationMin: 60, freq: .daily),
        ]
        return plan(
            occurrences: expandRules(rules, [], in: DateRange(from: "2026-08-24", to: "2026-08-24")),
            reminders: reminders, activities: [work.id: work, lunch.id: lunch], defaultReminders: defaults
        )
    }

    @Test func mergesWhatFallsOnTheSameMomentIntoOne() {
        let result = day(reminders: [
            makeReminder(ruleId: "rule-work", anchor: .end, offsetMin: 0),
            makeReminder(ruleId: "rule-lunch", anchor: .start, offsetMin: 0),
        ])
        #expect(result.count == 1)
        #expect(result.first?.fireAt == iso("2026-08-24T10:00:00Z"))
        #expect(result.first?.title == "Lunch")
        #expect(result.first?.body == "Starting now · 12:00\nWork · Ending now")
        #expect(result.first?.data["ruleId"] == "rule-lunch")
    }

    @Test func saysWhatComesNextThatDay() {
        let result = day(defaults: [DefaultReminder(anchor: .start, offsetMin: -5)])
        #expect(result.map(\.body) == ["Starts in 5 min · 09:00\nNext: Lunch · 12:00", "Starts in 5 min · 12:00"])
    }

    @Test func blocksStartingTogetherReadAsOneCountdown() {
        let names = ["Call", "Gym", "Lunch", "Walk"]
        let activities = Dictionary(uniqueKeysWithValues: names.map { name in
            let activity = makeActivity(id: "activity-\(name)", name: name)
            return (activity.id, activity)
        })
        let rules = names.map { name in
            makeRule(id: "rule-\(name)", activityId: "activity-\(name)", startMinute: name == "Walk" ? 900 : 840, freq: .daily)
        }
        let result = plan(
            occurrences: expandRules(rules, [], in: DateRange(from: "2026-08-24", to: "2026-08-24")),
            reminders: [
                makeReminder(ruleId: "rule-Gym", offsetMin: -2),
                makeReminder(ruleId: "rule-Lunch", offsetMin: -1),
                makeReminder(ruleId: "rule-Call", offsetMin: 0),
            ],
            activities: activities, defaultReminders: []
        )
        #expect(result.map(\.title) == ["Call", "Call", "Call"])
        #expect(result.map(\.body) == [
            "Starts in 2 min · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
            "Starts in 1 min · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
            "Starting now · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
        ])
    }

    @Test func everyEventReminderSharesOneSlot() {
        let result = day(defaults: [DefaultReminder(anchor: .start, offsetMin: -5)])
        #expect(result.allSatisfy { $0.slot == eventSlot })
    }
}

struct IosPendingCapTests {
    private func many() -> [Occurrence] {
        let rules = (0..<12).map { index in
            makeRule(
                id: "rule-\(index)", activityId: "activity-work", startMinute: 60 + index * 60,
                durationMin: 30, freq: .daily, startDate: "2026-08-24"
            )
        }
        return expandRules(rules, [], in: DateRange(from: "2026-08-24", to: "2026-09-30"))
    }

    @Test func neverExceedsTheBudget() {
        #expect(plan(occurrences: many()).count == scheduleBudget)
    }

    @Test func keepsTheNearestMomentsAndReturnsThemInOrder() {
        let times = plan(occurrences: many()).map(\.fireAt)
        #expect(times == times.sorted())
        #expect(times.allSatisfy { $0 > now })
    }

    @Test func honoursAnExplicitSmallerBudget() {
        #expect(plan(occurrences: many(), budget: 8).count == 8)
    }

    @Test func budgetSitsUnderTheOsCap() {
        #expect(scheduleBudget < iosPendingLimit)
    }
}

struct PlanFingerprintTests {
    @Test func isStableForAnUnchangedPlan() {
        #expect(planFingerprint(plan()) == planFingerprint(plan()))
    }

    @Test func changesWhenAFireTimeMoves() {
        let shifted = plan(defaultReminders: [DefaultReminder(anchor: .start, offsetMin: -15)])
        #expect(planFingerprint(plan()) != planFingerprint(shifted))
    }

    @Test func distinguishesAnEmptyPlan() {
        #expect(planFingerprint([]) != planFingerprint(plan()))
    }

    @Test func matchesTheTypeScriptHash() {
        let note = PlannedNotification(
            id: "a", kind: .event, fireAt: Date(timeIntervalSince1970: 1), title: "", body: ""
        )
        #expect(planFingerprint([]) == "811c9dc5")
        #expect(planFingerprint([note]) == "5fa15f4b")
    }
}
