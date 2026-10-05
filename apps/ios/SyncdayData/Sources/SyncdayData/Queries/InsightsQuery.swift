import SyncdayCore
import GRDB

/// A period looked back on: where the planned time went, and how much of the
/// plan got done.
public struct InsightsSnapshot: Hashable, Sendable {
    public var summary = RangeSummary(totals: [], totalMinutes: 0)
    public var review = PeriodReview(days: [], total: Completion(), focusMinutes: 0)
    public var activities: [Id: Activity] = [:]

    public init() {}

    public static func fetch(_ db: Database, in range: DateRange, today: LocalDate) throws -> InsightsSnapshot {
        let rules = try RuleRepository.active().fetchAll(db)
        let overrides = try OverrideRepository.active().fetchAll(db)
        let occurrences = expandRules(rules, overrides, in: range)
        let marks = indexMarks(try MarkRepository.active().fetchAll(db))
        let focus = try FocusSessionRepository.since(range.from).fetchAll(db)

        var snapshot = InsightsSnapshot()
        snapshot.summary = summariseByActivity(occurrences)
        snapshot.review = reviewPeriod(
            days: Dictionary(uniqueKeysWithValues: range.dates.map { ($0, segmentsForDay(occurrences, $0)) }),
            marks: marks,
            focus: focus.map { FocusMinutes(date: $0.date, minutes: $0.minutes) },
            today: today
        )
        snapshot.activities = Dictionary(
            try ActivityRepository.active().fetchAll(db).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first }
        )
        return snapshot
    }
}
