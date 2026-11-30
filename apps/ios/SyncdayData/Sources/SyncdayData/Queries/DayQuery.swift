import SyncdayCore
import GRDB

/// One calendar day, ready to draw: its segments, the next day's (so "next up"
/// survives the end of the evening), and everything the cards look up.
public struct DaySnapshot: Hashable, Sendable {
    public var segments: [DaySegment] = []
    public var nextDay: [DaySegment] = []
    public var activities: [Id: Activity] = [:]
    public var rules: [Id: ScheduleRule] = [:]
    public var groupNames: [Id: String] = [:]
    public var marks: MarkIndex = [:]
    public var checklist: [ChecklistItem] = []

    public init() {}

    public static func fetch(_ db: Database, on date: LocalDate) throws -> DaySnapshot {
        let rules = try RuleRepository.active().fetchAll(db)
        let overrides = try OverrideRepository.active().fetchAll(db)
        let next = date.adding(days: 1)
        // Deleted activities stay resolvable, so a block mid-sync never loses its look.
        let activities = try Activity.fetchAll(db)

        var snapshot = DaySnapshot()
        snapshot.segments = segmentsForDay(expandDay(rules, overrides, on: date), date)
        // A block running past midnight is already on today; its tail tomorrow
        // is the same block, not what comes next.
        let today = Set(snapshot.segments.map(\.occurrenceKey))
        snapshot.nextDay = segmentsForDay(expandDay(rules, overrides, on: next), next)
            .filter { !($0.continuesFromPrevDay && today.contains($0.occurrenceKey)) }
        snapshot.activities = Dictionary(activities.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        snapshot.rules = Dictionary(rules.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        snapshot.groupNames = Dictionary(
            try GroupRepository.active().fetchAll(db).map { ($0.id, $0.name) }, uniquingKeysWith: { first, _ in first }
        )
        snapshot.marks = indexMarks(try MarkRepository.active().fetchAll(db))
        let ruleIds = Set(snapshot.segments.map(\.ruleId))
        snapshot.checklist = try ChecklistRepository.active().fetchAll(db).filter { ruleIds.contains($0.ruleId) }
        return snapshot
    }

    public func checklist(for segment: DaySegment) -> [ChecklistItem] {
        let scope = rules[segment.ruleId]?.detailsScope(on: segment.occurrenceDate)
        return itemsForScope(checklist, ruleId: segment.ruleId, scope: scope)
    }

    public func mark(of segment: DaySegment) -> MarkOutcome? {
        markOf(marks, segment.ruleId, segment.occurrenceDate)
    }

    public func title(of segment: DaySegment) -> String? {
        segment.title ?? activities[segment.activityId]?.name
    }
}
