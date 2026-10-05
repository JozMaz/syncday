import Testing
@testable import SyncdayCore

struct PushRouteTests {
    @Test func opensTheGroupAnAnnouncementOrNewMemberBelongsTo() {
        #expect(PushRoute(["type": "note", "groupId": "g1"]) == .group("g1"))
        #expect(PushRoute(["type": "member", "groupId": "g1"]) == .group("g1"))
    }

    @Test func opensANewSharedEventOrTodayWithoutOne() {
        #expect(PushRoute(["type": "event", "ruleId": "r1"]) == .event(ruleId: "r1"))
        #expect(PushRoute(["type": "event"]) == .today)
    }

    @Test func sendsInvitesToSettingsWherePendingOnesAreListed() {
        #expect(PushRoute(["type": "invite"]) == .settings)
    }

    @Test func ignoresAnythingItDoesNotKnow() {
        #expect(PushRoute([:]) == nil)
        #expect(PushRoute(["type": "note"]) == nil)
    }
}
