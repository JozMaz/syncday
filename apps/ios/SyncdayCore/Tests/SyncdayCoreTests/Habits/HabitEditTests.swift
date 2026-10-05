import Testing
@testable import SyncdayCore

struct HabitEditTests {
    @Test func takesOnTheDraftAndAudienceButKeepsTheBookkeeping() {
        var habit = makeHabit(sortOrder: 4, authorId: "mum")
        let reading = habitPresets[2]
        habit.apply(reading, audience: HabitAudience(groupId: "fam", assigneeId: "kid"))
        #expect(habit.draft == reading)
        #expect(habit.groupId == "fam")
        #expect(habit.assigneeId == "kid")
        #expect(habit.id == "water")
        #expect(habit.sortOrder == 4)
        #expect(habit.authorId == "mum")
    }

    @Test func needsANameATargetAndAStep() {
        #expect(waterPreset.isComplete)
        var draft = waterPreset
        draft.name = "  \n"
        #expect(!draft.isComplete)
        draft = waterPreset
        draft.target = 0
        #expect(!draft.isComplete)
        draft = waterPreset
        draft.step = 0
        #expect(!draft.isComplete)
    }

    @Test func trimsTheName() {
        var draft = waterPreset
        draft.name = "  Water \n"
        #expect(draft.trimmed.name == "Water")
    }
}
