import SyncdayCore
import GRDB

/// One of the viewer's own goals over the past months, counted from their own
/// logs only.
public struct HabitHistory: Identifiable, Hashable, Sendable {
    /// Far enough back for a streak or a quarter's history, short enough to stay cheap.
    public static let days = 120

    public var habit: Habit
    public var totals: DailyTotals
    public var streak: Int

    public var id: Id { habit.id }

    public func progress(on date: LocalDate) -> Double {
        progressOf(habit, totals[date] ?? 0)
    }

    public static func fetch(_ db: Database, today: LocalDate, viewerId: Id?) throws -> [HabitHistory] {
        let habits = try HabitRepository.active().fetchAll(db)
            .filter { !$0.isArchived && isMyHabit($0, viewerId) }
        let logs = logsBy(try HabitLogRepository.since(today.adding(days: -days)).fetchAll(db), viewerId)
        return habits.map { habit in
            let totals = dailyTotals(logs, habit.id)
            return HabitHistory(habit: habit, totals: totals, streak: currentStreak(habit, totals, today))
        }
    }
}
