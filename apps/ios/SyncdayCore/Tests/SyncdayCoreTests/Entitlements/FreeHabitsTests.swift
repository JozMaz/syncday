import Testing
@testable import SyncdayCore

struct FreeHabitsTests {
    private func habit(_ id: Id, created: Timestamp, groupId: Id? = nil, isArchived: Bool = false, deletedAt: Timestamp? = nil) -> Habit {
        var habit = makeHabit(id: id, isArchived: isArchived, groupId: groupId, deletedAt: deletedAt)
        habit.createdAt = created
        return habit
    }

    @Test func theFirstThreePersonalGoalsAreFree() {
        let habits = [
            habit("d", created: "2026-10-04"), habit("a", created: "2026-10-01"), habit("c", created: "2026-10-03"),
            habit("b", created: "2026-10-02"),
        ]
        #expect(freePersonalHabitIds(habits) == ["a", "b", "c"])
    }

    @Test func sharedArchivedAndDeletedGoalsDoNotTakeAFreePlace() {
        let habits = [
            habit("shared", created: "2026-10-01", groupId: "family"),
            habit("old", created: "2026-10-01", isArchived: true),
            habit("gone", created: "2026-10-01", deletedAt: "2026-10-02"),
            habit("water", created: "2026-10-05"),
        ]
        #expect(freePersonalHabitIds(habits) == ["water"])
    }

    @Test func freeAddsUpToTheLimitAndProWithout() {
        #expect(canAddPersonalHabit(.free, personalCount: 0))
        #expect(canAddPersonalHabit(.free, personalCount: freeHabitLimit - 1))
        #expect(!canAddPersonalHabit(.free, personalCount: freeHabitLimit))
        #expect(canAddPersonalHabit(.pro, personalCount: 40))
    }
}
