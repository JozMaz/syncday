import Foundation
import Testing
@testable import SyncdayCore

private func notes(_ kind: NotificationKind, _ count: Int, startMs: Double = 0) -> [PlannedNotification] {
    (0..<count).map { i in
        PlannedNotification(
            id: "\(kind.rawValue)-\(i)", kind: kind,
            fireAt: Date(timeIntervalSince1970: (startMs + Double(i) * 60_000) / 1000),
            title: kind.rawValue, body: "", data: [:]
        )
    }
}

struct MergePlansTests {
    @Test func givesEventsEverySlotWhenNothingElseIsPlanned() {
        #expect(mergePlans([.event: notes(.event, 80)], total: 50).count == 50)
    }

    @Test func holdsHabitSlotsEvenWhenEventsWouldFillTheBudget() {
        let merged = mergePlans([.event: notes(.event, 80), .habit: notes(.habit, 30)], total: 50)
        #expect(merged.count == 50)
        #expect(merged.filter { $0.kind == .habit }.count == reservedSlots[.habit])
    }

    @Test func handsUnusedReservedSlotsBackToEvents() {
        let merged = mergePlans([.event: notes(.event, 80), .habit: notes(.habit, 2)], total: 50)
        #expect(merged.filter { $0.kind == .event }.count == 48)
    }

    @Test func keepsTheEarliestOfEachKindAndReturnsThemInTimeOrder() {
        let merged = mergePlans([.habit: notes(.habit, 20, startMs: 1000), .digest: notes(.digest, 1)], total: 50)
        #expect(merged.first?.kind == .digest)
        #expect(merged.map(\.id).contains("habit-0"))
        #expect(!merged.map(\.id).contains("habit-19"))
    }
}
