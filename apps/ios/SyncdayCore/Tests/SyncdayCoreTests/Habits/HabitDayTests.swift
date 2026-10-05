import Testing
@testable import SyncdayCore

private func member(_ userId: Id, in groupId: Id = "fam") -> GroupMember {
    GroupMember(id: "\(groupId)-\(userId)", groupId: groupId, userId: userId, role: .member, shareBusy: false, createdAt: "", updatedAt: "")
}

private let owner: AccessLookup = { GroupAccess(groupId: $0, policy: .owner, role: .owner) }
private let readOnly: AccessLookup = { GroupAccess(groupId: $0, policy: .owner, role: .member) }

struct HabitDayTests {
    @Test func countsTheViewersOwnLogsTowardsTheDay() throws {
        let logs = [
            makeLog(id: "a", amount: 1000, authorId: "kid"),
            makeLog(id: "b", amount: 1000, authorId: nil),
            makeLog(id: "c", amount: 1000, authorId: "mum"),
            makeLog(id: "d", date: "2026-09-28", amount: 2000, authorId: "kid"),
        ]
        let day = try #require(habitDays([makeHabit()], logs, viewerId: "kid", on: "2026-09-29").first)
        #expect(day.total == 2000)
        #expect(day.met)
        #expect(day.progress == 1)
        #expect(day.streak == 2)
        #expect(day.due)
    }

    @Test func leavesOutGoalsSetForSomeoneElse() {
        let habits = [makeHabit(id: "mine"), makeHabit(id: "theirs", groupId: "fam", assigneeId: "mum")]
        #expect(habitDays(habits, [], viewerId: "kid", on: "2026-09-29").map(\.id) == ["mine"])
    }

    @Test func knowsWhetherTheDayIsOneItIsSetFor() throws {
        let weekends = makeHabit(byWeekday: .weekend)
        let day = try #require(habitDays([weekends], [], viewerId: "kid", on: "2026-09-29").first)
        #expect(!day.due)
    }

    @Test func showsGroupGoalsToThoseWhoRunThemWithoutTheirOwnRing() throws {
        let habits = [makeHabit(id: "personal"), makeHabit(id: "shared", target: 1000, groupId: "fam")]
        let logs = [makeLog(habitId: "shared", amount: 500, authorId: "kid")]
        let members = [member("mum"), member("kid"), member("stranger", in: "other")]
        let goal = try #require(sharedGoals(habits, logs, members: members, viewerId: "mum", access: owner, on: "2026-09-29").first)
        #expect(goal.id == "shared")
        #expect(goal.people == [MemberProgress(userId: "kid", total: 500, progress: 0.5)])
    }

    @Test func hidesGroupGoalsFromThoseWhoCannotChangeThem() {
        let habits = [makeHabit(groupId: "fam")]
        #expect(sharedGoals(habits, [], members: [member("mum"), member("kid")], viewerId: "kid", access: readOnly, on: "2026-09-29").isEmpty)
    }

    @Test func skipsAGoalWithNobodyElseToFollow() {
        let habits = [makeHabit(groupId: "fam")]
        #expect(sharedGoals(habits, [], members: [member("mum")], viewerId: "mum", access: owner, on: "2026-09-29").isEmpty)
    }
}
