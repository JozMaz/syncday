import Testing
@testable import SyncdayCore

struct ActivityChoicesTests {
    @Test func offersOnlyLivePersonalActivitiesForAPersonalEvent() {
        let all = [
            makeActivity(id: "work"),
            makeActivity(id: "old", isArchived: true),
            makeActivity(id: "gone", deletedAt: testTimestamp),
            makeActivity(id: "club", groupId: "g1"),
        ]
        #expect(activityChoices(all, groupId: nil).map(\.id) == ["work"])
    }

    @Test func offersTheGroupsOwnPlusPersonalOnesWithoutACounterpart() {
        let all = [
            makeActivity(id: "gym", name: "Gym", symbol: "dumbbell"),
            makeActivity(id: "read", name: "Read", symbol: "book"),
            makeActivity(id: "club-gym", name: "Gym", symbol: "dumbbell", groupId: "g1"),
            makeActivity(id: "other", name: "Other", groupId: "g2"),
        ]
        #expect(activityChoices(all, groupId: "g1").map(\.id) == ["club-gym", "read"])
    }
}
