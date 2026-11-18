import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// Pro if either the store or the account says so. The store answers the
/// moment a purchase lands; the account follows once the webhook has run, and
/// is what the person's other devices go by. Signed out, nothing is Pro.
@Observable
final class Entitlements {
    let store: PurchaseStore
    let pendingPaywall: PendingPaywall
    private let session: Session
    private let sync: SyncCoordinator?
    private let cache: PlanCache
    #if DEBUG
    private static let forceProKey = "debug.forcePro"
    private let storage: any KeyValueStore
    /// Development builds only: Pro without a purchase, kept across launches.
    var forcesPro: Bool {
        didSet { storage.set(forcesPro ? "1" : nil, forKey: Self.forceProKey) }
    }
    #endif

    init(session: Session, storage: any KeyValueStore, sync: SyncCoordinator? = nil, store: PurchaseStore = PurchaseStore()) {
        self.session = session
        self.sync = sync
        self.store = store
        pendingPaywall = PendingPaywall(storage)
        cache = PlanCache(storage)
        #if DEBUG
        self.storage = storage
        forcesPro = storage.string(forKey: Self.forceProKey) == "1"
            || ProcessInfo.processInfo.environment["SYNCDAY_FORCE_PRO"] == "1"
        #endif
        follow()
    }

    /// What the App Store says right now about the signed-in account, or nil
    /// before it has answered for them.
    var storePlan: Plan? { store.plan(for: session.viewerId) }

    var plan: Plan {
        #if DEBUG
        if forcesPro { return .pro }
        #endif
        return known ?? .free
    }

    var isPro: Bool { SyncdayCore.isPro(plan) }

    func can(_ feature: PremiumFeature) -> Bool {
        isFeatureAllowed(plan, feature)
    }

    /// The stored account carries its plan across a relaunch without a network.
    private var known: Plan? {
        let best = [storePlan, session.account?.plan].compactMap { $0 }.max { $0.rank < $1.rank }
        if let best, SyncdayCore.isPro(best) { return best }
        return session.account?.plan ?? storePlan
    }

    private func follow() {
        Task { [session, store] in
            for await viewerId in Observations({ session.viewerId }) { await store.identify(viewerId) }
        }
        Task { [session, sync, cache] in
            for await (plan, storePlan, accountPlan) in Observations({ (self.plan, self.storePlan, session.account?.plan) }) {
                // Signed out, there is no plan to remember; signing out cleared it.
                guard accountPlan != nil else { continue }
                // The widgets read the plan from here, so they follow it too.
                cache.write(plan)
                // The store has the purchase but the account has not caught up:
                // the server asks RevenueCat now, and groups pull the owner's new plan.
                if let storePlan, SyncdayCore.isPro(storePlan), accountPlan != storePlan {
                    await session.syncPlan()
                    await sync?.syncNow()
                }
            }
        }
    }
}
