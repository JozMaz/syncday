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
    if offsetMin == 0 {
        return anchor == .start
            ? String(localized: "Starting now", comment: "Event reminder") : String(localized: "Ending now", comment: "Event reminder")
    }
    if magnitude >= 60 {
        let hours = jsRound(Double(magnitude) / 60)
        switch (offsetMin < 0, anchor) {
        case (true, .start): return String(localized: "Starts in \(hours) h", comment: "Event reminder, hours")
        case (true, .end): return String(localized: "Ends in \(hours) h", comment: "Event reminder, hours")
        case (false, .start): return String(localized: "Started \(hours) h ago", comment: "Event reminder, hours")
        case (false, .end): return String(localized: "Ended \(hours) h ago", comment: "Event reminder, hours")
        }
    }
    switch (offsetMin < 0, anchor) {
    case (true, .start): return String(localized: "Starts in \(magnitude) min", comment: "Event reminder, minutes")
    case (true, .end): return String(localized: "Ends in \(magnitude) min", comment: "Event reminder, minutes")
    case (false, .start): return String(localized: "Started \(magnitude) min ago", comment: "Event reminder, minutes")
    case (false, .end): return String(localized: "Ended \(magnitude) min ago", comment: "Event reminder, minutes")
    }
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
