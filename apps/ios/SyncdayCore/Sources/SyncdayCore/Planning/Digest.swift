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

private func plural(_ count: Int, _ word: String) -> String {
    "\(count) \(word)\(count == 1 ? "" : "s")"
}

private func briefingBody(_ segments: [DaySegment], _ activities: [Id: Activity]) -> String {
    let own = segments.filter { !$0.continuesFromPrevDay }
    guard let first = own.first else { return "Nothing planned yet. A good day to plan something good." }

    let name = first.title ?? activities[first.activityId]?.name ?? "your first plan"
    let important = own.filter { $0.priority == .high }.count
    var parts = [
        "\(plural(own.count, "plan")) today",
        "first up: \(name) at \(formatMinutes(first.startMinute))",
    ]
    if important > 0 { parts.append("\(important) important") }
    return "\(parts.joined(separator: " · "))."
}

private func reviewBody(_ segments: [DaySegment], _ marks: MarkIndex) -> String {
    let completion = completionOf(segments, marks)
    let total = completion.total
    if total == 0 { return "How did today go? Take a minute to plan tomorrow." }
    let open = total - completion.done - completion.missed
    if open == 0 { return "All \(plural(total, "plan")) settled. Nicely done." }
    return "\(completion.done) of \(total) done so far. Tick off the rest or carry them to tomorrow."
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
                    id: "digest:briefing:\(date)", minute: $0, title: "Good morning",
                    body: briefingBody(segments, input.activities)
                )
            },
            input.reviewMinute.map {
                DigestEntry(
                    id: "digest:review:\(date)", minute: $0, title: "Evening review",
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
