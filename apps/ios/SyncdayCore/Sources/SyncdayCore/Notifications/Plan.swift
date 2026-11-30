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
    /// The admin's words for the parts of a reminder, in the app's language.
    public var wording: ReminderWording

    public init(
        occurrences: [Occurrence], reminders: [Reminder], activities: [Id: Activity],
        defaultReminders: [DefaultReminder], quietHours: QuietHours, timeZone: TimeZone, now: Date,
        budget: Int? = nil, wording: ReminderWording = .builtIn
    ) {
        self.occurrences = occurrences
        self.reminders = reminders
        self.activities = activities
        self.defaultReminders = defaultReminders
        self.quietHours = quietHours
        self.timeZone = timeZone
        self.now = now
        self.budget = budget
        self.wording = wording
    }
}

private func groupReminders(_ reminders: [Reminder]) -> [Id: [Reminder]] {
    var byRule: [Id: [Reminder]] = [:]
    for reminder in reminders where !reminder.isDeleted && reminder.enabled {
        byRule[reminder.ruleId, default: []].append(reminder)
    }
    return byRule
}

public func planNotifications(_ input: PlanInput) -> [PlannedNotification] {
    let budget = input.budget ?? scheduleBudget
    let remindersByRule = groupReminders(input.reminders)
    var reminders: [EventReminder] = []
    var starts: [EventStart] = []

    for occurrence in input.occurrences {
        guard let activity = input.activities[occurrence.activityId], !activity.isDeleted else { continue }
        let title = occurrence.title ?? activity.name
        let startAt = toInstant(occurrence.date, occurrence.startMinute, in: input.timeZone)
        starts.append(EventStart(occurrence: occurrence, title: title, startAt: startAt))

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

            reminders.append(EventReminder(
                occurrence: occurrence, title: title, startAt: startAt, anchor: spec.anchor,
                offsetMin: spec.offsetMin, fireAt: fireAt
            ))
        }
    }

    let moments = mergeMoments(reminders, upcoming: starts, wording: input.wording)
    return Array(moments.sorted { $0.fireAt < $1.fireAt }.prefix(max(0, budget)))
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
