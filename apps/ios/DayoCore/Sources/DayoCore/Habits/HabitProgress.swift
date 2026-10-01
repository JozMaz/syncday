/// Daily totals for one habit, keyed by date.
public typealias DailyTotals = [LocalDate: Int]

public func dailyTotals(_ logs: [HabitLog], _ habitId: Id) -> DailyTotals {
    var totals: DailyTotals = [:]
    for log in logs where log.deletedAt == nil && log.habitId == habitId {
        totals[log.date, default: 0] += log.amount
    }
    return totals
}

public func progressOf(target: Int, _ total: Int) -> Double {
    if target <= 0 { return 0 }
    return min(1, max(0, Double(total) / Double(target)))
}

public func progressOf(_ habit: Habit, _ total: Int) -> Double {
    progressOf(target: habit.target, total)
}

public func isGoalMet(target: Int, _ total: Int) -> Bool {
    total >= target
}

public func isGoalMet(_ habit: Habit, _ total: Int) -> Bool {
    isGoalMet(target: habit.target, total)
}

/// The latest minute anything was logged on a day, or nil for none yet.
public func lastLogMinute(_ logs: [HabitLog], _ habitId: Id, _ date: LocalDate) -> Minutes? {
    logs
        .filter { $0.deletedAt == nil && $0.habitId == habitId && $0.date == date }
        .map(\.minute)
        .max()
}
