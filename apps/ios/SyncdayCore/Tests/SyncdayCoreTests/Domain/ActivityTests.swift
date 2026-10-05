import Testing
@testable import SyncdayCore

struct SameActivityLookTests {
    let gym = makeActivity(name: "Gym", symbol: "figure.run", color: .red)

    @Test func matchesOnNameIconAndColour() {
        #expect(sameActivityLook(gym, makeActivity(name: "Gym", symbol: "figure.run", color: .red)))
    }

    @Test func ignoresCaseAndPaddingInTheName() {
        #expect(sameActivityLook(gym, makeActivity(name: "  gym ", symbol: "figure.run", color: .red)))
    }

    @Test func separatesActivitiesThatOnlyShareAName() {
        #expect(!sameActivityLook(gym, makeActivity(name: "Gym", symbol: "dumbbell", color: .red)))
        #expect(!sameActivityLook(gym, makeActivity(name: "Gym", symbol: "figure.run", color: .blue)))
    }
}

struct MergeActivityChoicesTests {
    let shared = makeActivity(id: "shared", name: "Gym", symbol: "figure.run", color: .red)
    let mine = makeActivity(id: "mine", name: "Gym", symbol: "figure.run", color: .red)
    let other = makeActivity(id: "other", name: "Study", symbol: "book.fill", color: .teal)

    @Test func showsTheGroupCopyRatherThanADuplicate() {
        #expect(mergeActivityChoices([shared], [mine, other]).map(\.id) == ["shared", "other"])
    }

    @Test func keepsEverythingPersonalWhenTheGroupHasNothing() {
        #expect(mergeActivityChoices([], [mine, other]).map(\.id) == ["mine", "other"])
    }

    @Test func putsTheGroupsOwnActivitiesFirst() {
        #expect(mergeActivityChoices([shared], [other]).first?.id == "shared")
    }

    @Test func findsNothingInAnEmptyGroup() {
        #expect(findEquivalentActivity([], makeActivity()) == nil)
    }
}

struct FindActivityNamedTests {
    let work = makeActivity(id: "work", name: "Work")
    let groupWork = makeActivity(id: "group-work", name: "Work", groupId: "team")

    @Test func matchesRegardlessOfCaseAndStraySpaces() {
        #expect(findActivityNamed([work], "  work ", groupId: nil)?.id == "work")
        #expect(findActivityNamed([work], "Deep  work", groupId: nil) == nil)
    }

    @Test func keepsPersonalAndGroupLibrariesApart() {
        #expect(findActivityNamed([groupWork], "Work", groupId: nil) == nil)
        #expect(findActivityNamed([work, groupWork], "Work", groupId: "team")?.id == "group-work")
    }

    @Test func ignoresTheActivityBeingRenamedAndAnEmptyName() {
        #expect(findActivityNamed([work], "Work", groupId: nil, except: "work") == nil)
        #expect(findActivityNamed([work], "  ", groupId: nil) == nil)
    }
}
