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
        cache.clear()
        #expect(cache.read() == nil)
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

    @Test func aClearedRequestNeverOpens() {
        let pending = PendingPaywall(MemoryKeyValueStore())
        pending.request()
        pending.clear()
        #expect(!pending.take())
    }
}

struct NudgeStoreTests {
    private let nudge = EmptyDayNudge(
        enabled: true, minute: 480, weekdays: .workdays,
        messages: [NudgeMessage(title: NudgeText(en: "Hi 👋", cs: "Ahoj 👋"), body: NudgeText(en: "Plan it."))]
    )

    @Test func plansNothingUntilTheServerHasAnswered() {
        let store = NudgeStore(MemoryKeyValueStore())
        #expect(store.isOn)
        #expect(store.active() == nil)
        store.write(nudge)
        #expect(store.active() == nudge)
    }

    @Test func turningItOffHereKeepsWhatTheServerSaid() {
        let store = NudgeStore(MemoryKeyValueStore())
        store.write(nudge)
        store.setOn(false)
        #expect(!store.isOn)
        #expect(store.active() == nil)
        #expect(store.config() == nudge)
        store.setOn(true)
        #expect(store.active() == nudge)
    }
}
