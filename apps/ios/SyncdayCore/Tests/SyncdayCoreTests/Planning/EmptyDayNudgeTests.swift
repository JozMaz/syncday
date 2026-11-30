import Foundation
import Testing
@testable import SyncdayCore

/// 2026-09-28 is a Monday.
struct EmptyDayNudgeTests {
    let tz = TimeZone(identifier: "Europe/Prague")!
    let quietOff = QuietHours(enabled: false, fromMinute: 0, toMinute: 0)
    let week: [LocalDate] = (0..<7).map { LocalDate("2026-09-28").adding(days: $0) }
    let morning = NudgeMessage(
        title: NudgeText(en: "Good morning ☀️", cs: "Dobré ráno ☀️"),
        body: NudgeText(en: "Plan your day.", cs: "Naplánujte si den.")
    )

    private func nudge(
        enabled: Bool = true, weekdays: WeekdayMask = WeekdayMask(.monday, .wednesday, .friday),
        messages: [NudgeMessage]? = nil
    ) -> EmptyDayNudge {
        EmptyDayNudge(enabled: enabled, minute: 480, weekdays: weekdays, messages: messages ?? [morning])
    }

    private func plan(
        _ nudge: EmptyDayNudge, planned: [LocalDate: [DaySegment]] = [:], briefing: Set<LocalDate> = [],
        quiet: QuietHours? = nil, language: String = "en", now: Date? = nil
    ) -> [PlannedNotification] {
        let days = Dictionary(uniqueKeysWithValues: week.map { ($0, planned[$0] ?? []) })
        return planEmptyDayNudges(EmptyDayNudgeInput(
            nudge: nudge, days: days, briefingDates: briefing, quietHours: quiet ?? quietOff, language: language,
            now: now ?? toInstant("2026-09-28", 420, in: tz), timeZone: tz
        ))
    }

    @Test func comesOnlyOnTheChosenDaysWithNothingPlanned() {
        let result = plan(nudge(), planned: ["2026-09-30": [makeSegment(date: "2026-09-30")]])
        #expect(result.map(\.id) == ["nudge:2026-09-28", "nudge:2026-10-02"])
        #expect(result.first?.fireAt == toInstant("2026-09-28", 480, in: tz))
        #expect(result.first?.kind == .nudge)
        #expect(result.first?.slot == nudgeSlot)
        #expect(result.first?.data == ["date": "2026-09-28"])
    }

    @Test func skipsAMorningAlreadyGoneAndOneTheBriefingCovers() {
        let result = plan(nudge(), briefing: ["2026-10-02"], now: toInstant("2026-09-28", 600, in: tz))
        #expect(result.map(\.id) == ["nudge:2026-09-30"])
    }

    @Test func treatsWhatRunsOnFromTheNightBeforeAsNothingPlanned() {
        let night = makeSegment(date: "2026-09-28", startMinute: 0, endMinute: 360, continuesFromPrevDay: true)
        #expect(plan(nudge(), planned: ["2026-09-28": [night]]).first?.id == "nudge:2026-09-28")
    }

    @Test func speaksTheAppsLanguageAndFallsBackToEnglish() {
        #expect(plan(nudge(), language: "cs").first?.title == "Dobré ráno ☀️")
        #expect(plan(nudge(), language: "pl-PL").first?.body == "Plan your day.")
    }

    @Test func takesTheMessagesInTurnDayByDay() {
        let other = NudgeMessage(title: NudgeText(en: "One thing 🎯"), body: NudgeText(en: "Pick it."))
        let titles = plan(nudge(weekdays: .all, messages: [morning, other])).map(\.title)
        #expect(titles.count == 7)
        #expect(Set(titles) == ["Good morning ☀️", "One thing 🎯"])
        #expect(zip(titles, titles.dropFirst()).allSatisfy { $0 != $1 })
    }

    @Test func givesEachChosenDayItsOwnMessageMondayFirst() {
        let messages = ["Monday", "Wednesday", "Friday"].map {
            NudgeMessage(title: NudgeText(en: $0), body: NudgeText(en: "Plan it."))
        }
        let twoWeeks = (0..<14).map { LocalDate("2026-09-28").adding(days: $0) }
        let result = planEmptyDayNudges(EmptyDayNudgeInput(
            nudge: nudge(messages: messages), days: Dictionary(uniqueKeysWithValues: twoWeeks.map { ($0, []) }),
            briefingDates: [], quietHours: quietOff, language: "en", now: toInstant("2026-09-28", 420, in: tz), timeZone: tz
        ))
        #expect(result.map(\.title) == ["Monday", "Wednesday", "Friday", "Monday", "Wednesday", "Friday"])
    }

    @Test func takesTurnsWeekByWeekWhenThereAreMoreMessagesThanDays() {
        let messages = ["A", "B", "C", "D"].map { NudgeMessage(title: NudgeText(en: $0), body: NudgeText(en: "x")) }
        let mondays = (0..<4).map { LocalDate("2026-09-28").adding(days: 7 * $0) }
        let titles = mondays.map { date in
            messages[messageIndex(on: date, weekdays: WeekdayMask(.monday), count: messages.count)].title.en
        }
        #expect(Set(titles) == ["A", "B", "C", "D"])
    }

    @Test func staysSilentWhenTurnedOffOrInQuietHours() {
        #expect(plan(nudge(enabled: false)).isEmpty)
        #expect(plan(nudge(), quiet: QuietHours(enabled: true, fromMinute: 1320, toMinute: 540)).isEmpty)
        #expect(plan(nudge(messages: [])).isEmpty)
    }

    @Test func readsTheAdminsSettingsAsTheServerSendsThem() throws {
        let json = """
        {"enabled":true,"minute":450,"weekdays":42,"messages":[{"title":{"en":"Hi","cs":"Ahoj","pl":""},"body":{"en":"Plan","cs":"Plánujte","pl":""}}]}
        """
        let decoded = try JSONDecoder().decode(EmptyDayNudge.self, from: Data(json.utf8))
        #expect(decoded.weekdays == WeekdayMask(.monday, .wednesday, .friday))
        #expect(decoded.messages.first?.title.text(for: "pl") == "Hi")
    }
}
