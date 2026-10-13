import Foundation

public struct DigestInput: Sendable {
    public var briefingMinute: Minutes?
    public var reviewMinute: Minutes?
    /// Segments for today and tomorrow, keyed by date.
    public var days: [LocalDate: [DaySegment]]
    public var activities: [Id: Activity]
    public var marks: MarkIndex
    public var quietHours: QuietHours
    public var now: Date
    public var timeZone: TimeZone

    public init(
        briefingMinute: Minutes?, reviewMinute: Minutes?, days: [LocalDate: [DaySegment]],
        activities: [Id: Activity], marks: MarkIndex, quietHours: QuietHours, now: Date,
        timeZone: TimeZone
    ) {
        self.briefingMinute = briefingMinute
        self.reviewMinute = reviewMinute
        self.days = days
        self.activities = activities
        self.marks = marks
        self.quietHours = quietHours
        self.now = now
        self.timeZone = timeZone
    }
}

private struct DigestEntry {
    var id: String
    var minute: Minutes
    var title: String
    var body: String
    var categoryId: String?
}

private func briefingBody(_ segments: [DaySegment], _ activities: [Id: Activity]) -> String {
    let own = segments.filter { !$0.continuesFromPrevDay }
    guard let first = own.first else {
        return String(localized: "Nothing planned yet. Take a minute to plan your day.", comment: "Morning briefing")
    }

    let name = first.title ?? activities[first.activityId]?.name ?? String(localized: "your first plan", comment: "Morning briefing, when the first plan has no name")
    let time = formatMinutes(first.startMinute)
    let important = own.filter { $0.priority == .high }.count
    let summary = own.count == 1
        ? String(localized: "1 plan today: \(name) at \(time).", comment: "Morning briefing with a single plan: its name and start time")
        : String(
            localized: "\(own.count) plans today. First up: \(name) at \(time).",
            comment: "Morning briefing: how many plans, then the first one's name and start time"
        )
    guard important > 0 else { return summary }
    let marked = important == 1
        ? String(localized: "1 marked important.", comment: "Morning briefing: one plan is high priority")
        : String(localized: "\(important) marked important.", comment: "Morning briefing: how many plans are high priority")
    return summary + " " + marked
}

private func reviewBody(_ segments: [DaySegment], _ marks: MarkIndex) -> String {
    let completion = completionOf(segments, marks)
    let total = completion.total
    if total == 0 { return String(localized: "How did today go? Take a minute to plan tomorrow.", comment: "Evening review") }
    let open = total - completion.done - completion.missed
    if open == 0 {
        return total == 1
            ? String(localized: "Today's plan is settled. Nicely done.", comment: "Evening review: the only plan was done or skipped")
            : String(localized: "All \(total) plans settled. Nicely done.", comment: "Evening review: every plan was done or skipped")
    }
    return String(
        localized: "\(completion.done) of \(total) done so far. Tick off the rest or carry them to tomorrow.",
        comment: "Evening review"
    )
}

/// A morning briefing and an evening review, today and tomorrow. They are
/// re-planned whenever the schedule changes, so the counts stay current.
public func planDigests(_ input: DigestInput) -> [PlannedNotification] {
    let today = today(in: input.timeZone, now: input.now)
    var out: [PlannedNotification] = []

    for date in [today, today.adding(days: 1)] {
        let segments = input.days[date] ?? []
        let entries: [DigestEntry?] = [
            input.briefingMinute.map {
                DigestEntry(
                    id: "digest:briefing:\(date)", minute: $0, title: String(localized: "Good morning", comment: "Morning briefing title"),
                    body: briefingBody(segments, input.activities)
                )
            },
            input.reviewMinute.map {
                DigestEntry(
                    id: "digest:review:\(date)", minute: $0, title: String(localized: "Evening review", comment: "Evening review title"),
                    body: reviewBody(segments, input.marks), categoryId: "digest.review"
                )
            },
        ]

        for case let entry? in entries {
            if inQuietHours(entry.minute, input.quietHours) { continue }
            let fireAt = toInstant(date, entry.minute, in: input.timeZone)
            if fireAt <= input.now { continue }
            out.append(PlannedNotification(
                id: entry.id,
                kind: .digest,
                fireAt: fireAt,
                title: entry.title,
                body: entry.body,
                categoryId: entry.categoryId,
                data: ["date": date.description]
            ))
        }
    }

    return out.sorted { $0.fireAt < $1.fireAt }
}
