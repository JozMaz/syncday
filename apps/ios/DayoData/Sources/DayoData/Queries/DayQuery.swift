import DayoCore
import GRDB

/// One calendar day, ready to draw: its segments and the activities they use.
public struct DaySnapshot: Hashable, Sendable {
    public var segments: [DaySegment] = []
    public var activities: [Id: Activity] = [:]

    public init(segments: [DaySegment] = [], activities: [Id: Activity] = [:]) {
        self.segments = segments
        self.activities = activities
    }

    public static func fetch(_ db: Database, on date: LocalDate) throws -> DaySnapshot {
        let rules = try RuleRepository.active().fetchAll(db)
        let overrides = try OverrideRepository.active().fetchAll(db)
        // Deleted activities stay resolvable, so a block mid-sync never loses its look.
        let activities = try Activity.fetchAll(db)
        return DaySnapshot(
            segments: segmentsForDay(expandDay(rules, overrides, on: date), date),
            activities: Dictionary(activities.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        )
    }
}
