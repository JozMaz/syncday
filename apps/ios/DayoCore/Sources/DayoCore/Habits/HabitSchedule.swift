/// A habit with no days left set would never come round, so it counts as every day.
public func isHabitDue(_ byWeekday: WeekdayMask?, _ date: LocalDate) -> Bool {
    guard let mask = byWeekday, !mask.isEmpty else { return true }
    return mask.contains(date.weekday)
}

public func isHabitDue(_ habit: Habit, _ date: LocalDate) -> Bool {
    isHabitDue(habit.byWeekday, date)
}
