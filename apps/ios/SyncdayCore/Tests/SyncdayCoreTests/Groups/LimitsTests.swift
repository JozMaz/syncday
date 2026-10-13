import Foundation
import Testing
@testable import SyncdayCore

struct GroupLimitsTests {
    @Test func letsAFreeOwnerRunOneGroupOfThree() {
        #expect(groupLimits(.free) == GroupLimits(maxOwnedGroups: 1, maxMembers: 3))
        #expect(canCreateGroup(.free, ownedCount: 0))
        #expect(!canCreateGroup(.free, ownedCount: 1))
    }

    @Test func countsPendingInvitationsAgainstTheSeats() {
        #expect(canInvite(.free, Seats(members: 1, pending: 1)))
        #expect(!canInvite(.free, Seats(members: 1, pending: 2)))
        #expect(seatsLeft(.free, Seats(members: 2, pending: 0)) == 1)
    }

    @Test func givesProOwnersAnyNumberOfFamilySizedGroups() {
        #expect(canCreateGroup(.pro, ownedCount: 40))
        #expect(canInvite(.pro, Seats(members: 6, pending: 1)))
        #expect(!canInvite(.pro, Seats(members: 6, pending: 2)))
    }

    @Test func givesTeamOwnersGroupsOfUpTo50AndEverythingProHas() {
        #expect(canCreateGroup(.team, ownedCount: 40))
        #expect(canInvite(.team, Seats(members: 45, pending: 4)))
        #expect(!canInvite(.team, Seats(members: 45, pending: 5)))
        #expect(isPro(.team) && isFeatureAllowed(.team, .dayTemplates))
        #expect(!isPro(.free))
    }

    @Test func readsAPlanFromANewerServerAsPaid() throws {
        let plans = try JSONDecoder().decode([Plan].self, from: Data(#"["free","team","enterprise"]"#.utf8))
        #expect(plans == [.free, .team, .pro])
    }

    @Test func keepsADowngradedGroupAsItIsButLetsNobodyNewIn() {
        #expect(!canJoin(.free, members: 5))
        #expect(canJoin(.free, members: 2))
    }
}

struct GroupColourTests {
    @Test func isStableAndNeverGrey() {
        #expect(groupColour(id: "abc") == groupColour(id: "abc"))
        let colours = Set((0..<50).map { groupColour(id: "g\($0)") })
        #expect(colours.isDisjoint(with: [.slate, .graphite, .sand, .brown]))
    }
}
