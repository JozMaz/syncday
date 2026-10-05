import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// Pro if either the store or the account says so. The store answers the
/// moment a purchase lands; the account follows once the webhook has run, and
/// is what the person's other devices go by.
@Observable
final class Entitlements {
    let store: PurchaseStore
    let pendingPaywall: PendingPaywall
    private let session: Session
    private let cache: PlanCache
    private let cachedPlan: Plan?
    #if DEBUG
    private static let forceProKey = "debug.forcePro"
    private let storage: any KeyValueStore
    /// Development builds only: Pro without a purchase, kept across launches.
    var forcesPro: Bool {
        didSet { storage.set(forcesPro ? "1" : nil, forKey: Self.forceProKey) }
    }
    #endif

    init(session: Session, storage: any KeyValueStore, store: PurchaseStore = PurchaseStore()) {
        self.session = session
        self.store = store
        pendingPaywall = PendingPaywall(storage)
        cache = PlanCache(storage)
        cachedPlan = cache.read()
        #if DEBUG
        self.storage = storage
        forcesPro = storage.string(forKey: Self.forceProKey) == "1"
            || ProcessInfo.processInfo.environment["SYNCDAY_FORCE_PRO"] == "1"
        #endif
        follow()
    }

    /// What the App Store says right now, or nil before it has answered.
    var storePlan: Plan? { store.plan }

    var plan: Plan {
        #if DEBUG
        if forcesPro { return .pro }
        #endif
        return known ?? cachedPlan ?? .free
    }

    var isPro: Bool { plan == .pro }

    func can(_ feature: PremiumFeature) -> Bool {
        isFeatureAllowed(plan, feature)
    }

    private var known: Plan? {
        if storePlan == .pro || session.account?.plan == .pro { return .pro }
        return session.account?.plan ?? storePlan
    }

    private func follow() {
        Task { [session, store] in
            for await viewerId in Observations({ session.viewerId }) { await store.identify(viewerId) }
        }
        Task { [session, cache] in
            for await (plan, storePlan, accountPlan) in Observations({ (self.plan, self.storePlan, session.account?.plan) }) {
                // The widgets read the plan from here, so they follow it too.
                cache.write(plan)
                // The store has the purchase but the account has not caught up.
                if storePlan == .pro && accountPlan == .free { await session.refresh() }
            }
        }
    }
}
