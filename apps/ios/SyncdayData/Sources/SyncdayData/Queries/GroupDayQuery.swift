import SyncdayCore
import GRDB

/// What one group has on one day, each plan with the activity it is drawn from.
public struct GroupDay: Hashable, Sendable {
    public var plans: [Occurrence] = []
    public var activities: [Id: Activity] = [:]

    public init() {}

    public static func fetch(_ db: Database, groupId: Id, on date: LocalDate) throws -> GroupDay {
        let rules = try RuleRepository.active().filter(Column("groupId") == groupId).fetchAll(db)
        let overrides = try OverrideRepository.active().fetchAll(db)
        var day = GroupDay()
        day.plans = startingOn(date, expandDay(rules, overrides, on: date))
        // Deleted activities stay resolvable, so a plan mid-sync never loses its look.
        day.activities = Dictionary(
            try Activity.fetchAll(db, keys: Set(day.plans.map(\.activityId))).map { ($0.id, $0) },
            uniquingKeysWith: { first, _ in first }
        )
        return day
    }

    /// Leaves out the tail of yesterday's late plans; they belong to yesterday.
    private static func startingOn(_ date: LocalDate, _ occurrences: [Occurrence]) -> [Occurrence] {
        occurrences.filter { $0.date == date }.sorted { $0.startMinute < $1.startMinute }
    }
}
