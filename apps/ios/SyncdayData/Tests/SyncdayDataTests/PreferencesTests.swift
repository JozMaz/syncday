import SyncdayCore
import Testing
@testable import SyncdayData

struct PlanCacheTests {
    @Test func remembersTheLastKnownPlan() {
        let cache = PlanCache(MemoryKeyValueStore())
        #expect(cache.read() == nil)
        cache.write(.pro)
        #expect(cache.read() == .pro)
        cache.write(.free)
        #expect(cache.read() == .free)
    }

    @Test func ignoresAnythingThatIsNotAPlan() {
        let storage = MemoryKeyValueStore()
        storage.set("gold", forKey: PlanCache.key)
        #expect(PlanCache(storage).read() == nil)
    }
}

struct PendingPaywallTests {
    @Test func opensOncePerRequest() {
        let pending = PendingPaywall(MemoryKeyValueStore())
        #expect(!pending.take())
        pending.request()
        #expect(pending.take())
        #expect(!pending.take())
    }
}
