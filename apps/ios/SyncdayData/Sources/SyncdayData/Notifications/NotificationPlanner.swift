import SyncdayCore
import Foundation
import GRDB

/// What the plan depends on beyond the database.
public struct NotificationContext: Sendable {
    public var viewerId: Id?
    public var plan: Plan
    public var focus: RunningFocus?
    /// The morning nudge for a day with nothing planned; nil when it is off.
    public var nudge: EmptyDayNudge?
    /// The admin's words for event reminders, in the app's language.
    public var reminderWording: ReminderWording
    /// The app's own language, which the nudge is written in.
    public var language: String
    public var now: Date

    public init(
        viewerId: Id?, plan: Plan, focus: RunningFocus?, nudge: EmptyDayNudge? = nil,
        reminderWording: ReminderWording = .builtIn, language: String = "en", now: Date = .now
    ) {
        self.viewerId = viewerId
        self.plan = plan
        self.focus = focus
        self.nudge = nudge
        self.reminderWording = reminderWording
        self.language = language
        self.now = now
    }
}

/// Every local notification the device should hold right now. iOS keeps at
/// most 64 pending, so this is a rolling window over the nearest moments,
/// shared between kinds by `mergePlans`.
public enum NotificationPlanner {
    static let horizonDays = 7

    public static func plan(_ db: Database, _ context: NotificationContext) throws -> [PlannedNotification] {
        let settings = try SettingsRepository.fetch(db)
        let timeZone = TimeZone(identifier: settings.timeZone) ?? .current
        let today = SyncdayCore.today(in: timeZone, now: context.now)
        let rules = try RuleRepository.active().fetchAll(db)
        let overrides = try OverrideRepository.active().fetchAll(db)
        let activities = Dictionary(try Activity.fetchAll(db).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let groups = try GroupRepository.active().fetchAll(db)

        return mergePlans([
            .event: try events(db, rules, overrides, activities, groups, settings, timeZone, today, context),
            .habit: try habits(db, groups, settings, timeZone, today, context),
            .digest: try digests(db, rules, overrides, activities, settings, timeZone, today, context),
            .focus: planFocusNotifications(context.focus?.state.advanced(now: context.now), now: context.now),
            .nudge: nudges(rules, overrides, settings, timeZone, today, context),
        ])
    }

    /// The habits that may need a "+250 ml" style action registered.
    public static func habits(_ db: Database) throws -> [Habit] {
        try HabitRepository.active().fetchAll(db)
    }

    private static func events(
        _ db: Database, _ rules: [ScheduleRule], _ overrides: [OccurrenceOverride], _ activities: [Id: Activity],
        _ groups: [ScheduleGroup], _ settings: UserSettings, _ timeZone: TimeZone, _ today: LocalDate,
        _ context: NotificationContext
    ) throws -> [PlannedNotification] {
        // A shift assigned to someone else is theirs to be reminded of, not mine.
        let occurrences = expandRules(rules, overrides, in: DateRange(from: today, to: today.adding(days: horizonDays)))
            .filter { $0.assigneeId == nil || $0.assigneeId == context.viewerId }
        let planned = planNotifications(
            PlanInput(
                occurrences: occurrences, reminders: try ReminderRepository.active().fetchAll(db), activities: activities,
                defaultReminders: settings.defaultReminders, quietHours: settings.quietHours, timeZone: timeZone,
                now: context.now, budget: scheduleBudget, wording: context.reminderWording
            )
        )

        // A group with working hours keeps its reminders inside them.
        let groupOf = Dictionary(rules.map { ($0.id, $0.groupId) }, uniquingKeysWith: { first, _ in first })
        let offHours: [Id: QuietHours] = Dictionary(
            groups.compactMap { group in
                guard let from = group.workFrom, let to = group.workTo else { return nil }
                return (group.id, QuietHours(enabled: true, fromMinute: to, toMinute: from))
            },
            uniquingKeysWith: { first, _ in first }
        )
        return planned.filter { note in
            guard let ruleId = note.data["ruleId"], let groupId = groupOf[ruleId] ?? nil, let hours = offHours[groupId] else {
                return true
            }
            return !inQuietHours(minuteOfDay(in: timeZone, now: note.fireAt), hours)
        }
    }

    /// The viewer's own goals only. A personal goal needs the viewer's Pro; a
    /// shared one is covered by the group owner's, so a child's phone still
    /// nudges them about the water their parent set.
    private static func habits(
        _ db: Database, _ groups: [ScheduleGroup], _ settings: UserSettings, _ timeZone: TimeZone, _ today: LocalDate,
        _ context: NotificationContext
    ) throws -> [PlannedNotification] {
        let proGroups = Set(groups.filter { isPro($0.ownerPlan) }.map(\.id))
        let all = try habits(db)
        let personalAllowed = isFeatureAllowed(context.plan, .habits) ? nil : freePersonalHabitIds(all)
        let due = all.filter { habit in
            isMyHabit(habit, context.viewerId)
                && (habit.groupId.map(proGroups.contains) ?? personalAllowed.map { $0.contains(habit.id) } ?? true)
        }
        guard !due.isEmpty else { return [] }
        let logs = try HabitLogRepository.since(today.adding(days: -1)).fetchAll(db)
        return planHabitReminders(
            HabitReminderInput(
                habits: due, logs: logsBy(logs, context.viewerId), now: context.now, timeZone: timeZone,
                quietHours: settings.quietHours
            )
        )
    }

    private static func digests(
        _ db: Database, _ rules: [ScheduleRule], _ overrides: [OccurrenceOverride], _ activities: [Id: Activity],
        _ settings: UserSettings, _ timeZone: TimeZone, _ today: LocalDate, _ context: NotificationContext
    ) throws -> [PlannedNotification] {
        guard isFeatureAllowed(context.plan, .smartPlanning),
              settings.briefingMinute != nil || settings.reviewMinute != nil
        else { return [] }
        let tomorrow = today.adding(days: 1)
        let occurrences = expandRules(rules, overrides, in: DateRange(from: today, to: tomorrow))
        return planDigests(
            DigestInput(
                briefingMinute: settings.briefingMinute, reviewMinute: settings.reviewMinute,
                days: [today: segmentsForDay(occurrences, today), tomorrow: segmentsForDay(occurrences, tomorrow)],
                activities: activities, marks: indexMarks(try MarkRepository.active().fetchAll(db)),
                quietHours: settings.quietHours, now: context.now, timeZone: timeZone
            )
        )
    }

    /// A day counts as planned by what the viewer would be reminded of, so a
    /// shift assigned to someone else leaves it empty.
    private static func nudges(
        _ rules: [ScheduleRule], _ overrides: [OccurrenceOverride], _ settings: UserSettings, _ timeZone: TimeZone,
        _ today: LocalDate, _ context: NotificationContext
    ) -> [PlannedNotification] {
        guard let nudge = context.nudge, nudge.enabled else { return [] }
        let dates = (0..<horizonDays).map { today.adding(days: $0) }
        let occurrences = expandRules(rules, overrides, in: DateRange(from: today, to: dates.last ?? today))
            .filter { $0.assigneeId == nil || $0.assigneeId == context.viewerId }
        let briefs = isFeatureAllowed(context.plan, .smartPlanning) && settings.briefingMinute != nil
        return planEmptyDayNudges(
            EmptyDayNudgeInput(
                nudge: nudge, days: Dictionary(uniqueKeysWithValues: dates.map { ($0, segmentsForDay(occurrences, $0)) }),
                briefingDates: briefs ? [today, today.adding(days: 1)] : [], quietHours: settings.quietHours,
                language: context.language, now: context.now, timeZone: timeZone
            )
        )
    }
}
