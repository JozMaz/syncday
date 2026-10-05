import Foundation

public struct PlanInput: Sendable {
    public var occurrences: [Occurrence]
    public var reminders: [Reminder]
    public var activities: [Id: Activity]
    public var defaultReminders: [DefaultReminder]
    public var quietHours: QuietHours
    public var timeZone: TimeZone
    public var now: Date
    public var budget: Int?

    public init(
        occurrences: [Occurrence], reminders: [Reminder], activities: [Id: Activity],
        defaultReminders: [DefaultReminder], quietHours: QuietHours, timeZone: TimeZone, now: Date,
        budget: Int? = nil
    ) {
        self.occurrences = occurrences
        self.reminders = reminders
        self.activities = activities
        self.defaultReminders = defaultReminders
        self.quietHours = quietHours
        self.timeZone = timeZone
        self.now = now
        self.budget = budget
    }
}

private func groupReminders(_ reminders: [Reminder]) -> [Id: [Reminder]] {
    var byRule: [Id: [Reminder]] = [:]
    for reminder in reminders where !reminder.isDeleted && reminder.enabled {
        byRule[reminder.ruleId, default: []].append(reminder)
    }
    return byRule
}

private func describe(_ offsetMin: Int, _ anchor: ReminderAnchor) -> String {
    let magnitude = abs(offsetMin)
    let unit = magnitude >= 60 ? "\(jsRound(Double(magnitude) / 60)) h" : "\(magnitude) min"
    if offsetMin == 0 { return anchor == .start ? "Starting now" : "Ending now" }
    if offsetMin < 0 { return anchor == .start ? "Starts in \(unit)" : "Ends in \(unit)" }
    return anchor == .start ? "Started \(unit) ago" : "Ended \(unit) ago"
}

public func planNotifications(_ input: PlanInput) -> [PlannedNotification] {
    let budget = input.budget ?? scheduleBudget
    let remindersByRule = groupReminders(input.reminders)
    var planned: [PlannedNotification] = []

    for occurrence in input.occurrences {
        guard let activity = input.activities[occurrence.activityId], !activity.isDeleted else { continue }

        let specs = remindersByRule[occurrence.ruleId]?.map {
            DefaultReminder(anchor: $0.anchor, offsetMin: $0.offsetMin)
        } ?? input.defaultReminders

        for spec in specs {
            let anchorMinute = spec.anchor == .start
                ? occurrence.startMinute
                : occurrence.startMinute + occurrence.durationMin
            let fireMinute = anchorMinute + spec.offsetMin
            if inQuietHours(fireMinute, input.quietHours) { continue }

            let fireAt = toInstant(occurrence.date, fireMinute, in: input.timeZone)
            if fireAt <= input.now { continue }

            planned.append(PlannedNotification(
                id: "\(occurrence.key):\(spec.anchor.rawValue):\(spec.offsetMin)",
                kind: .event,
                fireAt: fireAt,
                title: occurrence.title ?? activity.name,
                body: "\(describe(spec.offsetMin, spec.anchor)) · \(formatMinutes(occurrence.startMinute))",
                data: [
                    "ruleId": occurrence.ruleId,
                    "date": occurrence.date.description,
                    "occurrenceKey": occurrence.key,
                    "activityId": occurrence.activityId,
                ]
            ))
        }
    }

    return Array(planned.sorted { $0.fireAt < $1.fireAt }.prefix(max(0, budget)))
}

/// Lets the scheduler skip a rewrite when nothing changed, which otherwise
/// happens on every foreground.
public func planFingerprint(_ plan: [PlannedNotification]) -> String {
    var hash: UInt32 = 0x811c9dc5
    for item in plan {
        for unit in "\(item.id)@\(epochMilliseconds(item.fireAt))|".utf16 {
            hash ^= UInt32(unit)
            hash = hash &* 0x01000193
        }
    }
    return String(hash, radix: 16)
}
