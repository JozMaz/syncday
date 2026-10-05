import Testing
@testable import SyncdayCore

private struct Row: SyncRow, Equatable {
    var id: Id
    var updatedAt: Timestamp
    var deletedAt: Timestamp?
}

private func row(_ id: Id, _ updatedAt: Timestamp, _ deletedAt: Timestamp? = nil) -> Row {
    Row(id: id, updatedAt: updatedAt, deletedAt: deletedAt)
}

struct ResolveIncomingTests {
    @Test func appliesARowTheClientHasNeverSeen() {
        #expect(resolveIncoming(nil, row("a", "2026-08-24T10:00:00Z")) == .apply)
    }

    @Test func appliesANewerServerRow() {
        let local = row("a", "2026-08-24T10:00:00Z")
        #expect(resolveIncoming(local, row("a", "2026-08-24T11:00:00Z")) == .apply)
    }

    @Test func keepsANewerLocalEdit() {
        let local = row("a", "2026-08-24T12:00:00Z")
        #expect(resolveIncoming(local, row("a", "2026-08-24T11:00:00Z")) == .skip)
    }

    @Test func treatsAnEqualTimestampAsNoChange() {
        let local = row("a", "2026-08-24T12:00:00Z")
        #expect(resolveIncoming(local, row("a", "2026-08-24T12:00:00Z")) == .skip)
    }

    @Test func replicatesATombstoneLikeAnyOtherUpdate() {
        let local = row("a", "2026-08-24T10:00:00Z")
        let incoming = row("a", "2026-08-24T11:00:00Z", "2026-08-24T11:00:00Z")
        #expect(resolveIncoming(local, incoming) == .apply)
    }

    @Test func doesNotResurrectARowDeletedLaterOnThisDevice() {
        let local = row("a", "2026-08-24T13:00:00Z", "2026-08-24T13:00:00Z")
        #expect(resolveIncoming(local, row("a", "2026-08-24T11:00:00Z")) == .skip)
    }
}

struct PlanMergeTests {
    @Test func splitsIncomingRowsByDecision() {
        let local = [row("a", "2026-08-24T12:00:00Z"), row("b", "2026-08-24T09:00:00Z")]
        let incoming = [
            row("a", "2026-08-24T11:00:00Z"),
            row("b", "2026-08-24T10:00:00Z"),
            row("c", "2026-08-24T10:00:00Z"),
        ]

        let plan = planMerge(local, incoming)
        #expect(plan.apply.map(\.id) == ["b", "c"])
        #expect(plan.skipped.map(\.id) == ["a"])
    }

    @Test func handlesAnEmptyPull() {
        #expect(planMerge([row("a", "2026-08-24T12:00:00Z")], [Row]()) == MergePlan(apply: [], skipped: []))
    }
}

struct PendingRowsTests {
    private struct Tracked: SyncTracked {
        var id: Id
        var syncStatus: SyncStatus
    }

    @Test func selectsOnlyRowsTheServerHasNotSeen() {
        let rows = [
            Tracked(id: "a", syncStatus: .pending),
            Tracked(id: "b", syncStatus: .synced),
            Tracked(id: "c", syncStatus: .pending),
        ]
        #expect(pendingRows(rows).map(\.id) == ["a", "c"])
    }
}
