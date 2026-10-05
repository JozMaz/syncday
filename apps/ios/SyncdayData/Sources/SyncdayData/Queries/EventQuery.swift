import SyncdayCore
import GRDB

/// One event, ready for its detail screen: the rule, every change made to its
/// days, how each went, its checklist and who is coming.
public struct EventSnapshot: Hashable, Sendable {
    /// Nil once the event has been deleted.
    public var rule: ScheduleRule?
    public var overrides: [OccurrenceOverride] = []
    public var activities: [Id: Activity] = [:]
    public var marks: MarkIndex = [:]
    public var checklist: [ChecklistItem] = []
    public var responses: [EventResponse] = []

    public init() {}

    public static func fetch(_ db: Database, ruleId: Id) throws -> EventSnapshot {
        var snapshot = EventSnapshot()
        guard let rule = try RuleRepository.active().filter(key: ruleId).fetchOne(db) else { return snapshot }
        let byRule = Column("ruleId") == ruleId

        snapshot.rule = rule
        snapshot.overrides = try OverrideRepository.active().filter(byRule).fetchAll(db)
        // Deleted activities stay resolvable, so the event never loses its look mid-sync.
        let ids = Set([rule.activityId] + snapshot.overrides.compactMap(\.activityId))
        snapshot.activities = Dictionary(
            try Activity.filter(keys: ids).fetchAll(db).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first }
        )
        snapshot.marks = indexMarks(try MarkRepository.active().filter(byRule).fetchAll(db))
        snapshot.checklist = try ChecklistRepository.active().filter(byRule).fetchAll(db)
        snapshot.responses = try ClubRepository.responses().filter(byRule).fetchAll(db)
        return snapshot
    }

    /// The occurrence shown on `date`, including one that began the evening
    /// before and runs into it; nil when the event does not fall on that day.
    public func occurrence(on date: LocalDate) -> Occurrence? {
        guard let rule else { return nil }
        let occurrences = expandDay([rule], overrides, on: date).filter { $0.ruleId == rule.id }
        return occurrences.first { $0.date == date } ?? occurrences.first { $0.date == date.adding(days: -1) }
    }

    public func mark(of occurrence: Occurrence) -> MarkOutcome? {
        markOf(marks, occurrence.ruleId, occurrence.date)
    }

    /// The lines for one scope: nil for the series' own list, a date for that day's.
    public func checklist(scope: LocalDate?) -> [ChecklistItem] {
        rule.map { itemsForScope(checklist, ruleId: $0.id, scope: scope) } ?? []
    }

    public func rsvp(on date: LocalDate, viewerId: Id?) -> (summary: RsvpSummary, mine: RsvpAnswer?) {
        guard let rule else { return (RsvpSummary(), nil) }
        return summarizeRsvp(responses, ruleId: rule.id, date: date, viewerId: viewerId)
    }
}
