import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct GroupRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var groups: GroupRepository { GroupRepository(database) }

    private func group(_ id: Id, name: String = "Team") -> ScheduleGroup {
        ScheduleGroup(id: id, name: name, ownerId: "me", eventPolicy: .everyone, ownerPlan: .free, createdAt: "t", updatedAt: "t")
    }

    private func member(_ groupId: Id) -> GroupMember {
        GroupMember(id: "m-\(groupId)", groupId: groupId, userId: "me", role: .owner, shareBusy: false, createdAt: "t", updatedAt: "t")
    }

    @Test func mirroringPutsTheGroupAndMembershipInPlace() async throws {
        try await groups.mirror(group("g1"), member: member("g1"))
        try await groups.mirror(group("g1", name: "Renamed"), member: member("g1"))
        #expect(try await groups.get("g1")?.name == "Renamed")
        #expect(try await groups.ids() == ["g1"])
        #expect(try await database.reader.read { try GroupRepository.members().fetchAll($0) }.map(\.groupId) == ["g1"])
    }

    @Test func forgettingDropsOnlyThatGroupsRows() async throws {
        try await groups.mirror(group("g1"), member: member("g1"))
        try await groups.mirror(group("g2"), member: member("g2"))
        try await database.writer.write { db in
            try activity(id: "mine").insert(db)
            try activity(id: "one", groupId: "g1").insert(db)
            try activity(id: "two", groupId: "g2").insert(db)
            try rule(id: "r1", groupId: "g1").insert(db)
        }
        try await groups.forget("g1")
        #expect(try await groups.ids() == ["g2"])
        #expect(try await groups.get("g1") == nil)
        #expect(try fetchAll(database, Activity.self).map(\.id).sorted() == ["mine", "two"])
        #expect(try fetchAll(database, ScheduleRule.self).isEmpty)
        #expect(try fetchAll(database, GroupMember.self).map(\.groupId) == ["g2"])
    }

    @Test func listsLiveActivitiesInTheGivenGroups() async throws {
        try await database.writer.write { db in
            try activity(id: "mine").insert(db)
            try activity(id: "one", groupId: "g1").insert(db)
            var gone = activity(id: "gone", groupId: "g1")
            gone.deletedAt = "t"
            try gone.insert(db)
            try activity(id: "two", groupId: "g2").insert(db)
        }
        #expect(try await groups.activities(inGroups: ["g1"]).map(\.id) == ["one"])
        #expect(try await groups.activities(inGroups: []).isEmpty)
    }

    @Test func profilesAreListedAsTheyAre() async throws {
        try await database.writer.write { db in try Profile(id: "p1", firstName: "Ana", updatedAt: "t").insert(db) }
        #expect(try await database.reader.read { try GroupRepository.profiles().fetchAll($0) }.map(\.firstName) == ["Ana"])
    }
}
