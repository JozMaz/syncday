import Testing
@testable import DayoCore

private func created(_ id: Id, _ createdAt: Timestamp) -> Activity {
    var activity = makeActivity(id: id, name: id)
    activity.createdAt = createdAt
    return activity
}

private let opened = "2026-08-24T10:00:00.000Z"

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

struct PickCreatedActivityTests {
    @Test func ignoresActivitiesThatAlreadyExisted() {
        let existing = [created("a", "2026-08-01T00:00:00.000Z"), created("b", opened)]
        #expect(pickCreatedActivity(existing, after: opened) == nil)
    }

    @Test func findsOneCreatedAfterTheEditorOpened() {
        let list = [created("old", "2026-08-01T00:00:00.000Z"), created("new", "2026-08-24T10:05:00.000Z")]
        #expect(pickCreatedActivity(list, after: opened)?.id == "new")
    }

    @Test func prefersTheNewestWhenSeveralWereCreated() {
        let list = [created("first", "2026-08-24T10:01:00.000Z"), created("second", "2026-08-24T10:02:00.000Z")]
        #expect(pickCreatedActivity(list, after: opened)?.id == "second")
    }

    @Test func stopsRepeatingOnceTheTimestampHasBeenHandled() throws {
        let list = [created("new", "2026-08-24T10:05:00.000Z")]
        let first = try #require(pickCreatedActivity(list, after: opened))
        #expect(pickCreatedActivity(list, after: first.createdAt) == nil)
        #expect(pickCreatedActivity([], after: opened) == nil)
    }
}
