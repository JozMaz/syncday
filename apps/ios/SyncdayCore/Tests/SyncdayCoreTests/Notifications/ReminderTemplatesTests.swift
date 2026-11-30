import Foundation
import Testing
@testable import SyncdayCore

/// The admin's wording laid over the reminders `PlanTests` checks in plain words.
struct ReminderTemplatesTests {
    let tz = TimeZone(identifier: "Europe/Prague")!
    let now = try! Date("2026-08-24T06:00:00Z", strategy: .iso8601)
    let names = ["Call", "Gym", "Walk"]

    private func plan(_ wording: ReminderWording) -> [PlannedNotification] {
        let activities = Dictionary(uniqueKeysWithValues: names.map { name in
            let activity = makeActivity(id: "activity-\(name)", name: name)
            return (activity.id, activity)
        })
        let rules = names.map { name in
            makeRule(id: "rule-\(name)", activityId: "activity-\(name)", startMinute: name == "Walk" ? 900 : 840, durationMin: 30, freq: .daily)
        }
        return planNotifications(PlanInput(
            occurrences: expandRules(rules, [], in: DateRange(from: "2026-08-24", to: "2026-08-24")),
            reminders: [
                makeReminder(ruleId: "rule-Call", offsetMin: -5),
                makeReminder(ruleId: "rule-Gym", anchor: .end, offsetMin: 30),
            ],
            activities: activities, defaultReminders: [], quietHours: QuietHours(enabled: false, fromMinute: 0, toMinute: 0),
            timeZone: tz, now: now, wording: wording
        ))
    }

    @Test func fillsEveryPartTheAdminWrote() {
        let wording = ReminderWording(
            title: "⏰ {title}", countdown: "{countdown} ({time})", other: "🔸 {title}: {countdown}",
            alongside: "👯 With {names}", next: "👉 Then {next} at {time}"
        )
        let first = plan(wording).first
        #expect(first?.title == "⏰ Call")
        #expect(first?.body == "Starts in 5 min (14:00)\n👯 With Gym\n👉 Then Walk at 15:00")
    }

    @Test func keepsTheAppsOwnWordsWhereAPartIsLeftEmpty() {
        let first = plan(ReminderWording(title: "⏰ {title}")).first
        #expect(first?.title == "⏰ Call")
        #expect(first?.body == "Starts in 5 min · 14:00\nAt the same time: Gym\nNext: Walk · 15:00")
        #expect(plan(.builtIn).first?.title == "Call")
    }

    @Test func picksTheAppsLanguageAndTreatsAnEmptyOneAsUnset() {
        let templates = ReminderTemplates(
            title: NudgeText(en: "⏰ {title}", cs: "🔔 {title}"), countdown: NudgeText(en: ""), other: NudgeText(en: ""),
            alongside: NudgeText(en: ""), next: NudgeText(en: "Then {next}", cs: "")
        )
        #expect(templates.wording(for: "cs").title == "🔔 {title}")
        #expect(templates.wording(for: "pl-PL").title == nil)
        #expect(templates.wording(for: "cs").next == nil)
        #expect(templates.wording(for: "en").next == "Then {next}")
    }

    @Test func readsWhatTheServerSends() throws {
        let part = #"{"en":"","cs":"","pl":""}"#
        let json = #"{"title":{"en":"⏰ {title}","cs":"","pl":""},"countdown":\#(part),"other":\#(part),"alongside":\#(part),"next":\#(part)}"#
        let decoded = try JSONDecoder().decode(ReminderTemplates.self, from: Data(json.utf8))
        #expect(decoded.wording(for: "en").title == "⏰ {title}")
    }
}
