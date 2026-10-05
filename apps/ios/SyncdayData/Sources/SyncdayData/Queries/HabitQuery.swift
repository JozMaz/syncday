import SyncdayCore
import GRDB

/// The habits in use and their recent logs, enough for today's tiles, their
/// streaks and the shared goals card.
public struct HabitSnapshot: Hashable, Sendable {
    public var habits: [Habit] = []
    public var logs: [HabitLog] = []

    public init() {}

    public static func fetch(_ db: Database, on date: LocalDate) throws -> HabitSnapshot {
        var snapshot = HabitSnapshot()
        snapshot.habits = try HabitRepository.active().filter(Column("isArchived") == false).fetchAll(db)
        snapshot.logs = try HabitLogRepository.since(date.adding(days: -habitHistoryDays)).fetchAll(db)
        return snapshot
    }
}
