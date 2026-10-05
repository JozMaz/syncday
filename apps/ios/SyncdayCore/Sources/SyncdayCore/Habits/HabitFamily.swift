/// A habit the viewer is meant to do: their own, or one set for them or everyone.
public func isMyHabit(_ habit: Habit, _ viewerId: Id?) -> Bool {
    if habit.groupId == nil { return true }
    return habit.assigneeId == nil || habit.assigneeId == viewerId
}

/// Logging is only for the person the habit is for.
public func canLogHabit(_ habit: Habit, _ viewerId: Id?) -> Bool {
    isMyHabit(habit, viewerId)
}

/// Setting the goal belongs to whoever may add events to the group, e.g. a parent.
public func canEditHabit(_ habit: Habit, _ viewerId: Id?, _ access: GroupAccess?) -> Bool {
    if habit.groupId == nil { return habit.authorId == nil || habit.authorId == viewerId }
    return canWriteEvents(access)
}

/// One person's logs; a log not yet stamped by the server is the viewer's own.
public func logsBy(_ logs: [HabitLog], _ userId: Id?) -> [HabitLog] {
    logs.filter { $0.authorId == nil || $0.authorId == userId }
}

public struct MemberProgress: Hashable, Sendable {
    public var userId: Id
    public var total: Int
    public var progress: Double

    public init(userId: Id, total: Int, progress: Double) {
        self.userId = userId
        self.total = total
        self.progress = progress
    }
}

/// How each person a shared goal is for is doing on one day.
public func memberProgress(
    _ habit: Habit, _ memberIds: [Id], _ logs: [HabitLog], _ date: LocalDate
) -> [MemberProgress] {
    let people = habit.assigneeId.map { [$0] } ?? memberIds
    return people.map { userId in
        let own = logs.filter { $0.authorId == userId }
        let total = dailyTotals(own, habit.id)[date] ?? 0
        return MemberProgress(userId: userId, total: total, progress: progressOf(habit, total))
    }
}
