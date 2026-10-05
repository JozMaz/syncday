import SyncdayCore
import Foundation
import Testing
@testable import SyncdayData

struct RunningFocusStoreTests {
    let storage = MemoryKeyValueStore()
    var store: RunningFocusStore { RunningFocusStore(storage) }

    private let running = RunningFocus(
        state: FocusState.start(.default, now: Date(timeIntervalSince1970: 1_790_000_000)),
        title: "Write", symbol: "pencil", color: .coral, activityId: "a1", ruleId: "r1"
    )

    @Test func keepsTheSessionAcrossLaunches() {
        store.write(running)
        #expect(RunningFocusStore(storage).read() == running)
    }

    @Test func forgetsTheSessionOnceItEnds() {
        store.write(running)
        store.write(nil)
        #expect(store.read() == nil)
        #expect(storage.data(forKey: RunningFocusStore.key) == nil)
    }

    @Test func treatsUnreadableDataAsNoSession() {
        storage.set(Data("not json".utf8), forKey: RunningFocusStore.key)
        #expect(store.read() == nil)
    }
}
