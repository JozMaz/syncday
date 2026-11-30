import Foundation

/// Words in each language the app speaks; one left empty falls back to English.
public struct NudgeText: Codable, Hashable, Sendable {
    public var en: String
    public var cs: String
    public var pl: String

    public init(en: String, cs: String = "", pl: String = "") {
        self.en = en
        self.cs = cs
        self.pl = pl
    }

    /// `language` as the app reports its own, such as "cs" or "pl-PL".
    public func text(for language: String) -> String {
        let chosen = switch language.prefix(2) {
        case "cs": cs
        case "pl": pl
        default: en
        }
        return chosen.isEmpty ? en : chosen
    }
}

public struct NudgeMessage: Codable, Hashable, Sendable {
    public var title: NudgeText
    public var body: NudgeText

    public init(title: NudgeText, body: NudgeText) {
        self.title = title
        self.body = body
    }
}

/// The morning note on a day with nothing planned, as set in the admin.
public struct EmptyDayNudge: Codable, Hashable, Sendable {
    public var enabled: Bool
    /// Minute of the day, in the phone's own time zone.
    public var minute: Minutes
    public var weekdays: WeekdayMask
    /// One for each chosen day, Monday first: the first goes out on the first
    /// chosen day of the week, the second on the next. With more messages than
    /// days they take turns week by week; with fewer they repeat.
    public var messages: [NudgeMessage]

    public init(enabled: Bool, minute: Minutes, weekdays: WeekdayMask, messages: [NudgeMessage]) {
        self.enabled = enabled
        self.minute = minute
        self.weekdays = weekdays
        self.messages = messages
    }
}

public struct EmptyDayNudgeInput: Sendable {
    public var nudge: EmptyDayNudge
    /// Each day ahead that may get one, with what is planned on it.
    public var days: [LocalDate: [DaySegment]]
    /// Days the morning briefing already covers; it says the same and more.
    public var briefingDates: Set<LocalDate>
    public var quietHours: QuietHours
    public var language: String
    public var now: Date
    public var timeZone: TimeZone

    public init(
        nudge: EmptyDayNudge, days: [LocalDate: [DaySegment]], briefingDates: Set<LocalDate>,
        quietHours: QuietHours, language: String, now: Date, timeZone: TimeZone
    ) {
        self.nudge = nudge
        self.days = days
        self.briefingDates = briefingDates
        self.quietHours = quietHours
        self.language = language
        self.now = now
        self.timeZone = timeZone
    }
}

/// A newer nudge replaces an older one still showing, so they never pile up.
public let nudgeSlot = "nudge"

/// A nudge for each chosen weekday ahead with nothing of its own planned. Only
/// what the phone knows of now counts, and every change plans them again.
public func planEmptyDayNudges(_ input: EmptyDayNudgeInput) -> [PlannedNotification] {
    let nudge = input.nudge
    let count = nudge.messages.count
    guard nudge.enabled, count > 0, !inQuietHours(nudge.minute, input.quietHours) else { return [] }

    return input.days.keys.sorted().compactMap { date in
        // Something running on from the night before leaves the day itself unplanned.
        let planned = (input.days[date] ?? []).contains { !$0.continuesFromPrevDay }
        guard nudge.weekdays.contains(date.weekday), !input.briefingDates.contains(date), !planned else { return nil }
        let fireAt = toInstant(date, nudge.minute, in: input.timeZone)
        guard fireAt > input.now else { return nil }

        let message = nudge.messages[messageIndex(on: date, weekdays: nudge.weekdays, count: count)]
        return PlannedNotification(
            id: "nudge:\(date)",
            kind: .nudge,
            fireAt: fireAt,
            title: message.title.text(for: input.language),
            body: message.body.text(for: input.language),
            data: ["date": date.description],
            slot: nudgeSlot
        )
    }
}

/// The week as the admin lists it.
private let mondayFirst: [Weekday] = [.monday, .tuesday, .wednesday, .thursday, .friday, .saturday, .sunday]

/// Which message a day gets: the chosen days are counted Monday first, week
/// after week since 1970, so every phone picks the same one on the same day.
func messageIndex(on date: LocalDate, weekdays: WeekdayMask, count: Int) -> Int {
    let chosen = mondayFirst.filter(weekdays.contains)
    let position = chosen.firstIndex(of: date.weekday) ?? 0
    // 1970-01-01 was a Thursday, so three days on, the weeks start on Monday.
    let week = Int((Double(date.dayNumber + 3) / 7).rounded(.down))
    let ordinal = week * chosen.count + position
    return ((ordinal % count) + count) % count
}
