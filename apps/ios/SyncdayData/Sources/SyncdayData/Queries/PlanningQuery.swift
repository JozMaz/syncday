import SyncdayCore
import GRDB

/// What could fill a free stretch, ranked by what the person usually does
/// around that time, with the activities the cards draw from.
public struct GapSuggestions: Hashable, Sendable {
    /// Four weeks is long enough to see a habit and short enough to forget an old one.
    public static let historyDays = 28

    public var suggestions: [GapSuggestion] = []
    public var activities: [Id: Activity] = [:]

    public init() {}

    public static func fetch(_ db: Database, on date: LocalDate, gap: Gap, limit: Int = 4) throws -> GapSuggestions {
        let personal = try ActivityRepository.active().fetchAll(db).filter { !$0.isArchived && $0.groupId == nil }
        let history = expandRules(
            try RuleRepository.active().fetchAll(db),
            try OverrideRepository.active().fetchAll(db),
            in: DateRange(from: date.adding(days: -historyDays), to: date.adding(days: -1))
        )

        var result = GapSuggestions()
        result.suggestions = suggestForGap(gap, personal, history, limit: limit)
        result.activities = Dictionary(personal.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        return result
    }
}

/// The events of a day that nobody marked done or missed.
public enum UnfinishedQuery {
    public static func fetch(_ db: Database, on date: LocalDate) throws -> [DaySegment] {
        let segments = segmentsForDay(
            expandDay(try RuleRepository.active().fetchAll(db), try OverrideRepository.active().fetchAll(db), on: date), date
        )
        return unfinishedOn(segments, indexMarks(try MarkRepository.active().fetchAll(db)))
    }
}
