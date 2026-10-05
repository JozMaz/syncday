import Testing
@testable import SyncdayCore

private func access(_ policy: EventPolicy, _ role: GroupRole) -> GroupAccess {
    GroupAccess(groupId: "g1", policy: policy, role: role)
}

private struct Row: SharedRow {
    var groupId: Id?
    var authorId: Id?
}

struct CanWriteEventsTests {
    @Test func letsTheOwnerWriteWhateverThePolicySays() {
        #expect(canWriteEvents(access(.owner, .owner)))
        #expect(canWriteEvents(access(.editors, .owner)))
        #expect(canWriteEvents(access(.everyone, .owner)))
    }

    @Test func locksEveryoneElseOutUnderTheOwnerOnlyPolicy() {
        #expect(!canWriteEvents(access(.owner, .editor)))
        #expect(!canWriteEvents(access(.owner, .member)))
    }

    @Test func admitsOnlyChosenEditorsUnderTheEditorsPolicy() {
        #expect(canWriteEvents(access(.editors, .editor)))
        #expect(!canWriteEvents(access(.editors, .member)))
    }

    @Test func admitsEveryMemberUnderTheOpenPolicy() {
        #expect(canWriteEvents(access(.everyone, .editor)))
        #expect(canWriteEvents(access(.everyone, .member)))
    }

    @Test func refusesSomeoneWhoIsNotInTheGroupAtAll() {
        #expect(!canWriteEvents(nil))
    }
}

struct CanManageGroupTests {
    @Test func isTheOwnerAlone() {
        #expect(canManageGroup(access(.everyone, .owner)))
        #expect(!canManageGroup(access(.everyone, .editor)))
        #expect(!canManageGroup(access(.everyone, .member)))
        #expect(!canManageGroup(nil))
    }
}

struct CanEditSharedTests {
    let lookup = accessLookup([access(.editors, .editor)])

    @Test func letsSomeoneEditTheirOwnPersonalEvent() {
        #expect(canEditShared(Row(groupId: nil, authorId: "me"), "me", lookup))
    }

    @Test func refusesAPersonalEventThatBelongsToSomeoneElse() {
        #expect(!canEditShared(Row(groupId: nil, authorId: "other"), "me", lookup))
    }

    @Test func acceptsARowWrittenBeforeTheAccountExisted() {
        #expect(canEditShared(Row(groupId: nil, authorId: nil), "me", lookup))
    }

    @Test func letsAGroupWriterEditAnEventSomeoneElseAdded() {
        #expect(canEditShared(Row(groupId: "g1", authorId: "other"), "me", lookup))
    }

    @Test func refusesAGroupEventWhenThePolicyShutsTheViewerOut() {
        let readOnly = accessLookup([access(.owner, .member)])
        #expect(!canEditShared(Row(groupId: "g1", authorId: "me"), "me", readOnly))
    }

    @Test func refusesAGroupTheViewerIsNotInEvenForTheirOwnRow() {
        #expect(!canEditShared(Row(groupId: "other-group", authorId: "me"), "me", lookup))
    }
}

struct CanMoveSharedTests {
    let writable = accessLookup([
        GroupAccess(groupId: "writable", policy: .everyone, role: .member),
        GroupAccess(groupId: "readonly", policy: .owner, role: .member),
    ])

    @Test func sharesAPersonalEventIntoAGroupTheViewerCanWrite() {
        #expect(canMoveShared(Row(groupId: nil, authorId: "me"), "writable", "me", writable))
    }

    @Test func refusesPushingAnEventIntoAGroupTheViewerOnlyReads() {
        #expect(!canMoveShared(Row(groupId: nil, authorId: "me"), "readonly", "me", writable))
    }

    @Test func pullsAGroupEventBackToPersonalWhenTheViewerCanEditIt() {
        #expect(canMoveShared(Row(groupId: "writable", authorId: "other"), nil, "me", writable))
    }

    @Test func refusesToMoveAnEventTheViewerCannotEditInTheFirstPlace() {
        #expect(!canMoveShared(Row(groupId: "readonly", authorId: "other"), nil, "me", writable))
    }

    @Test func stillRefusesANoOpMoveWhenTheViewerCannotEditTheRow() {
        #expect(!canMoveShared(Row(groupId: "readonly", authorId: "me"), "readonly", "me", writable))
    }

    @Test func allowsANoOpMoveTheViewerCouldMakeAnyway() {
        #expect(canMoveShared(Row(groupId: "writable", authorId: "me"), "writable", "me", writable))
    }
}

struct DescribeAccessTests {
    @Test func tellsAWriterTheyCanAddEvents() {
        #expect(describeAccess(access(.everyone, .member)).canWrite)
    }

    @Test func tellsAReaderTheyCanOnlyLook() {
        let described = describeAccess(access(.owner, .member))
        #expect(!described.canWrite)
        #expect(!described.canManage)
        #expect(described.summary == "You can view events")
    }
}
