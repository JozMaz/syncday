import SyncdayCore
import GRDB

/// What the event editor reads and writes: a rule with its reminders, note and
/// checklist, changed either for the whole series or for one day of it.
public struct EventRepository: Sendable {
    private let database: AppDatabase
    private var activities: ActivityRepository { ActivityRepository(database) }
    private var rules: RuleRepository { RuleRepository(database) }
    private var overrides: OverrideRepository { OverrideRepository(database) }
    private var reminders: ReminderRepository { ReminderRepository(database) }
    private var checklist: ChecklistRepository { ChecklistRepository(database) }

    public init(_ database: AppDatabase) {
        self.database = database
    }

    /// The event as it shows on `date`, so the form matches the card it was
    /// opened from even when that day was moved; nil once the rule is gone.
    public func load(_ ruleId: Id, on date: LocalDate) async throws -> EventEdit? {
        try await database.reader.read { db in
            guard let rule = try RuleRepository.active().filter(key: ruleId).fetchOne(db) else { return nil }
            let overrides = try OverrideRepository.active().filter(Column("ruleId") == ruleId).fetchAll(db)
            let occurrence = expandDay([rule], overrides, on: date).first { $0.ruleId == ruleId && $0.date == date }
            let reminders = try ReminderRepository.active()
                .filter(Column("ruleId") == ruleId && Column("enabled") == true)
                .fetchAll(db)
                .map { ReminderSpec(anchor: $0.anchor, offsetMin: $0.offsetMin) }
            let items = try ChecklistRepository.active().filter(Column("ruleId") == ruleId).fetchAll(db)
            let dayNotes = overrides.first { $0.occurrenceDate == date }?.notes

            return EventEdit(
                rule: rule,
                draft: EventDraft(rule, occurrence: occurrence, reminders: reminders),
                details: EventDetailsDraft(
                    scope: rule.detailScope,
                    series: DetailsLayer(
                        notes: rule.notes ?? "",
                        checklist: itemsForScope(items, ruleId: ruleId, scope: nil).map(ChecklistDraft.init)
                    ),
                    day: DetailsLayer(
                        notes: dayNotes ?? "",
                        checklist: itemsForScope(items, ruleId: ruleId, scope: date).map(ChecklistDraft.init)
                    )
                )
            )
        }
    }

    /// A group event has to point at an activity everyone in the group can see,
    /// or their cards would have no name, icon or colour to draw.
    @discardableResult
    public func create(_ draft: EventDraft, details: EventDetailsDraft) async throws -> Id {
        let activityId = try await activities.ensureInGroup(draft.activityId, groupId: draft.groupId)
        let rule = try await rules.create(
            RuleDraft(
                activityId: activityId, title: draft.trimmedTitle, startMinute: draft.startMinute,
                durationMin: draft.durationMin, freq: draft.freq, interval: draft.interval,
                byWeekday: draft.freq == .weekly ? draft.byWeekday : nil, startDate: draft.startDate,
                untilDate: draft.untilDate, priority: draft.priority,
                assigneeId: draft.groupId == nil ? nil : draft.assigneeId, groupId: draft.groupId
            )
        )
        try await reminders.replace(forRule: rule.id, with: draft.reminders)
        try await saveDetails(rule.id, freq: draft.freq, on: draft.startDate, details, loaded: EventDetailsDraft())
        return rule.id
    }

    /// One day only changes what a day can hold — time, activity, title and
    /// priority — and leaves the series and its reminders alone. The note and
    /// checklist carry their own scope, so they are written the same either way.
    public func save(
        _ ruleId: Id, on date: LocalDate, _ draft: EventDraft, details: EventDetailsDraft,
        loaded: EventDetailsDraft, scope: EditScope
    ) async throws {
        let activityId = try await activities.ensureInGroup(draft.activityId, groupId: draft.groupId)
        switch scope {
        case .occurrence:
            try await overrides.modify(ruleId, on: date) { day in
                day.startMinute = draft.startMinute
                day.durationMin = draft.durationMin
                day.activityId = activityId
                day.title = draft.trimmedTitle
                day.priority = draft.priority
            }
        case .series:
            try await rules.update(ruleId) { rule in
                rule.activityId = activityId
                rule.title = draft.trimmedTitle
                rule.startMinute = draft.startMinute
                rule.durationMin = draft.durationMin
                rule.freq = draft.freq
                rule.interval = draft.interval
                rule.byWeekday = draft.freq == .weekly ? draft.byWeekday : nil
                rule.byMonthDay = nil
                rule.startDate = draft.startDate
                rule.untilDate = draft.untilDate
                rule.priority = draft.priority
                rule.groupId = draft.groupId
                rule.assigneeId = draft.groupId == nil ? nil : draft.assigneeId
            }
            try await reminders.replace(forRule: ruleId, with: draft.reminders)
        }
        try await saveDetails(ruleId, freq: draft.freq, on: date, details, loaded: loaded)
    }

    public func remove(_ ruleId: Id, on date: LocalDate, scope: EditScope) async throws {
        switch scope {
        case .occurrence: try await overrides.cancel(ruleId, on: date)
        case .series: try await rules.delete(ruleId)
        }
    }

    /// Only what changed is written back, so an untouched day layer never
    /// creates an override.
    private func saveDetails(
        _ ruleId: Id, freq: Frequency, on date: LocalDate, _ details: EventDetailsDraft, loaded: EventDetailsDraft
    ) async throws {
        let scope = details.editedScope(freq)
        let notes = details.series.notes.trimmedOrNil
        try await rules.update(ruleId) { rule in
            rule.detailScope = scope
            rule.notes = notes
        }
        try await checklist.saveDrafts(ruleId, scope: nil, details.series.checklist)
        guard freq != .none else { return }

        let dayNotes = details.day.notes.trimmedOrNil
        if dayNotes != loaded.day.notes.trimmedOrNil {
            try await overrides.modify(ruleId, on: date) { $0.notes = dayNotes }
        }
        try await checklist.saveDrafts(ruleId, scope: date, details.day.checklist)
    }
}
