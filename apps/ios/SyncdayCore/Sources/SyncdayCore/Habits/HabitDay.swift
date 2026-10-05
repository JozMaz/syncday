/// Far enough back for a streak or a quarter's history, short enough to stay cheap.
public let habitHistoryDays = 120

/// One of the viewer's goals as it stands on a day.
public struct HabitDay: Identifiable, Hashable, Sendable {
    public var habit: Habit
    public var total: Int
    public var progress: Double
    public var met: Bool
    public var streak: Int
    /// Whether the day is one of the days it is set for.
    public var due: Bool
    public var totals: DailyTotals

    public var id: Id { habit.id }
}

/// The viewer's own goals for the day, counted from their own logs only.
public func habitDays(_ habits: [Habit], _ logs: [HabitLog], viewerId: Id?, on date: LocalDate) -> [HabitDay] {
    let mine = logsBy(logs, viewerId)
    return habits
        .filter { isMyHabit($0, viewerId) }
        .map { habit in
            let totals = dailyTotals(mine, habit.id)
            let total = totals[date] ?? 0
            return HabitDay(
                habit: habit, total: total, progress: progressOf(habit, total), met: isGoalMet(habit, total),
                streak: currentStreak(habit, totals, date), due: isHabitDue(habit, date), totals: totals
            )
        }
}

/// A group goal and how each person it is for is getting on.
public struct SharedGoal: Identifiable, Hashable, Sendable {
    public var habit: Habit
    public var people: [MemberProgress]

    public var id: Id { habit.id }
}

/// Group goals the viewer may manage, with everyone else's progress on the day.
/// The viewer's own progress is already on their tile, so they are left out.
public func sharedGoals(
    _ habits: [Habit], _ logs: [HabitLog], members: [GroupMember], viewerId: Id?, access: AccessLookup,
    on date: LocalDate
) -> [SharedGoal] {
    habits.compactMap { habit in
        guard let groupId = habit.groupId, canEditHabit(habit, viewerId, access(groupId)) else { return nil }
        let others = members.filter { $0.groupId == groupId && $0.userId != viewerId }.map(\.userId)
        let people = memberProgress(habit, others, logs, date)
        return people.isEmpty ? nil : SharedGoal(habit: habit, people: people)
    }
}
