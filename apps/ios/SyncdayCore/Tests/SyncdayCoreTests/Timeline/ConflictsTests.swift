import Testing
@testable import SyncdayCore

private func seg(_ key: String, _ startMinute: Minutes, _ endMinute: Minutes, _ ruleId: Id? = nil) -> DaySegment {
    makeSegment(key: key, ruleId: ruleId ?? key, startMinute: startMinute, endMinute: endMinute)
}

private func keys(_ list: [DaySegment]?) -> [String] {
    (list ?? []).map(\.key)
}

struct ConflictsForTests {
    @Test func pairsOnlyEventsThatOverlapEachOtherDirectly() {
        let map = conflictsFor([seg("a", 540, 600), seg("b", 580, 660), seg("c", 630, 700)])
        #expect(keys(map["a"]) == ["b"])
        #expect(keys(map["b"]) == ["a", "c"])
        #expect(keys(map["c"]) == ["b"])
    }

    @Test func doesNotCountBlocksThatOnlyTouch() {
        #expect(conflictsFor([seg("a", 540, 600), seg("b", 600, 660)]).isEmpty)
    }

    @Test func worksOnUnsortedInputAndIdenticalBlocks() {
        let map = conflictsFor([seg("b", 540, 600), seg("a", 540, 600)])
        #expect(keys(map["a"]) == ["b"])
        #expect(conflictsFor([]).isEmpty)
    }
}

struct ConflictsWithSlotTests {
    @Test func ignoresTheEventBeingEdited() {
        let day = [seg("a", 540, 600, "rule-a"), seg("b", 560, 620, "rule-b")]
        #expect(keys(conflictsWithSlot(Slot(startMinute: 550, endMinute: 570, ruleId: "rule-a"), day)) == ["b"])
    }
}

struct ScopeTests {
    @Test func filtersByGroup() {
        #expect(inScope(nil, .personal))
        #expect(!inScope("g1", .personal))
        #expect(inScope("g1", .group("g1")))
        #expect(inScope("g2", .all))
    }

    @Test func targetsTheGroupOfAGroupScopeOnly() {
        #expect(scopeTarget(.group("g1")) == "g1")
        #expect(scopeTarget(.all) == nil)
    }

    @Test func forgetsAGroupThatIsGone() {
        #expect(resolveScope("g1", ["g2"]) == .all)
        #expect(resolveScope("g2", ["g2"]) == .group("g2"))
        #expect(resolveScope(nil, []) == .all)
    }
}
