import Testing
@testable import SyncdayCore

private func access(_ role: GroupRole, _ policy: EventPolicy = .editors) -> GroupAccess {
    GroupAccess(groupId: "fam", policy: policy, role: role)
}

struct FamilyHabitsTests {
    @Test func isMineWhenPersonalForEveryoneOrForMe() {
        #expect(isMyHabit(makeHabit(), "kid"))
        #expect(isMyHabit(makeHabit(groupId: "fam"), "kid"))
        #expect(isMyHabit(makeHabit(groupId: "fam", assigneeId: "kid"), "kid"))
        #expect(!isMyHabit(makeHabit(groupId: "fam", assigneeId: "mum"), "kid"))
    }

    @Test func letsOnlyThoseWhoRunTheGroupChangeASharedGoal() {
        let shared = makeHabit(groupId: "fam", authorId: "mum")
        #expect(canEditHabit(shared, "mum", access(.owner)))
        #expect(!canEditHabit(shared, "kid", access(.member)))
        #expect(canEditHabit(makeHabit(authorId: "kid"), "kid", nil))
    }

    @Test func keepsEachPersonToTheirOwnLogs() {
        let logs = [makeLog(authorId: "kid"), makeLog(authorId: "mum"), makeLog(authorId: nil)]
        #expect(logsBy(logs, "kid").count == 2)
    }

    @Test func reportsProgressForEveryoneAGoalIsFor() {
        let habit = makeHabit(target: 1000, groupId: "fam")
        let logs = [makeLog(amount: 500, authorId: "kid"), makeLog(amount: 1000, authorId: "dad")]
        #expect(memberProgress(habit, ["kid", "dad", "mum"], logs, "2026-09-29") == [
            MemberProgress(userId: "kid", total: 500, progress: 0.5),
            MemberProgress(userId: "dad", total: 1000, progress: 1),
            MemberProgress(userId: "mum", total: 0, progress: 0),
        ])
        let assigned = makeHabit(target: 1000, groupId: "fam", assigneeId: "kid")
        #expect(memberProgress(assigned, ["kid", "dad"], logs, "2026-09-29").map(\.userId) == ["kid"])
    }
}
