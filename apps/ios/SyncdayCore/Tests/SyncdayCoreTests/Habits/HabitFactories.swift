@testable import SyncdayCore

func makeHabit(
    id: Id = "water", target: Int = waterPreset.target, byWeekday: WeekdayMask? = waterPreset.byWeekday,
    remindEveryMin: Int? = waterPreset.remindEveryMin, sortOrder: Int = 0, isArchived: Bool = false,
    groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil, deletedAt: Timestamp? = nil
) -> Habit {
    var draft = waterPreset
    draft.target = target
    draft.byWeekday = byWeekday
    draft.remindEveryMin = remindEveryMin
    return Habit(
        id: id, draft: draft, sortOrder: sortOrder, isArchived: isArchived, groupId: groupId,
        authorId: authorId, assigneeId: assigneeId, createdAt: "", updatedAt: "", deletedAt: deletedAt
    )
}

func makeLog(
    id: Id = "log", habitId: Id = "water", date: LocalDate = "2026-09-29", amount: Int = 250,
    minute: Minutes = 600, groupId: Id? = nil, authorId: Id? = nil, deletedAt: Timestamp? = nil
) -> HabitLog {
    HabitLog(
        id: id, habitId: habitId, date: date, amount: amount, minute: minute, groupId: groupId,
        authorId: authorId, createdAt: "", updatedAt: "", deletedAt: deletedAt
    )
}
