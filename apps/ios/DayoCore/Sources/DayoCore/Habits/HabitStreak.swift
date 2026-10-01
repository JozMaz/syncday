private func metOn(_ habit: Habit, _ totals: DailyTotals, _ date: LocalDate) -> Bool {
    isGoalMet(habit, totals[date] ?? 0)
}

private func previousDueDay(_ habit: Habit, _ date: LocalDate) -> LocalDate {
    var day = date.adding(days: -1)
    while !isHabitDue(habit, day) { day = day.adding(days: -1) }
    return day
}

/// Due days in a row the goal was met, up to today. Days the habit is not set
/// for are passed over rather than breaking the run, and today still being in
/// progress does not break it either; it only adds to it once met.
public func currentStreak(_ habit: Habit, _ totals: DailyTotals, _ today: LocalDate) -> Int {
    var day = isHabitDue(habit, today) && metOn(habit, totals, today) ? today : previousDueDay(habit, today)
    var count = 0
    while metOn(habit, totals, day) {
        count += 1
        day = previousDueDay(habit, day)
    }
    return count
}

public func bestStreak(_ habit: Habit, _ totals: DailyTotals) -> Int {
    let met = totals.keys
        .filter { isHabitDue(habit, $0) && metOn(habit, totals, $0) }
        .sorted()

    var best = 0
    var run = 0
    var previous: LocalDate?
    for date in met {
        run = previous != nil && previousDueDay(habit, date) == previous ? run + 1 : 1
        best = max(best, run)
        previous = date
    }
    return best
}
