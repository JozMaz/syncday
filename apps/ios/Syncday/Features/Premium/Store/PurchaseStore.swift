import SyncdayCore
import Foundation
import Observation
import RevenueCat

/// The App Store side of Pro, through RevenueCat. Purchases are tied to our
/// account id, which is also what the server's webhook receives, so a purchase
/// on one device follows the account everywhere.
@Observable
final class PurchaseStore {
    /// Must match the entitlement id set up in RevenueCat and read by the webhook.
    static let proEntitlement = "pro"
    /// Team products unlock this as well as Pro: groups of up to 50.
    static let teamEntitlement = "team"

    /// What the store last said, or nil before it has answered.
    private(set) var plan: Plan?
    /// The RevenueCat user `plan` was said about.
    private var owner: String?
    /// Off in any build without the RevenueCat key.
    var isEnabled: Bool { apiKey != nil }

    private let apiKey: String?
    private var packages: [String: Package] = [:]
    private var listener: Task<Void, Never>?
    private var retry: Task<Void, Never>?
    /// The store's last answer, weighed again once it is known whether sandbox purchases count.
    private var lastInfo: CustomerInfo?
    /// Nil until StoreKit has said where the app came from; until then a sandbox purchase counts for nothing.
    private var acceptsSandbox: Bool?

    init(apiKey: String? = StoreConfiguration.apiKey) {
        self.apiKey = apiKey
    }

    /// The store's plan only while it speaks for this account: never one left
    /// over from whoever was identified before, nor one from a failed log-in.
    func plan(for accountId: Id?) -> Plan? {
        guard let accountId, owner == accountId, purchases?.appUserID == accountId else { return nil }
        return plan
    }

    /// Follows the signed-in account: configures on first use, then logs in or
    /// out as the account changes. A failure is tried again after a growing pause.
    func identify(_ accountId: Id?) async {
        retry?.cancel()
        await identify(accountId, attempt: 0)
    }

    /// Five seconds, doubling to at most five minutes.
    static func retryDelay(after attempt: Int) -> Duration {
        .seconds(min(300, 5 << min(attempt, 6)))
    }

    /// The current offering, yearly first since that is the one to pitch.
    func offers() async throws -> [PlanOffer] {
        guard let purchases else { return [] }
        let available = try await purchases.offerings().current?.availablePackages ?? []
        packages = Dictionary(available.map { ($0.identifier, $0) }, uniquingKeysWith: { first, _ in first })
        return available.map(PlanOffer.init).sorted { $0.kind < $1.kind }
    }

    /// Products whose free trial this person can still take. The App Store
    /// offers a trial once per subscription group; an unknown answer counts as
    /// no, as RevenueCat advises.
    func trialEligibility(_ offers: [PlanOffer]) async -> Set<String> {
        let ids = offers.filter { $0.freeTrial != nil }.map(\.productId)
        guard let purchases, !ids.isEmpty else { return [] }
        let answers = await purchases.checkTrialOrIntroDiscountEligibility(productIdentifiers: ids)
        return Set(ids.filter { answers[$0]?.status == .eligible })
    }

    /// How the App Store sheet ended. A payment the store took but RevenueCat
    /// has not granted yet is asked about again before it counts as a failure,
    /// so nobody is left on the free plan without a word.
    func purchase(_ offer: PlanOffer) async throws -> PurchaseOutcome {
        guard let purchases, let package = packages[offer.id] else { throw PurchaseIssue.planUnavailable }
        do {
            let result = try await purchases.purchase(package: package)
            update(result.customerInfo)
            if result.userCancelled { return .cancelled }
            if !hasPro { try await confirm() }
            return .purchased
        } catch ErrorCode.purchaseCancelledError {
            return .cancelled
        } catch ErrorCode.paymentPendingError {
            return .pending
        }
    }

    /// Whether the restore found Pro.
    func restore() async throws -> Bool {
        guard let purchases else { return false }
        let info = try await purchases.restorePurchases()
        update(info)
        return hasPro
    }

    /// Asks the store again, e.g. after an offer code was redeemed in Apple's sheet.
    func refresh() async {
        guard let info = try? await purchases?.customerInfo(fetchPolicy: .fetchCurrent) else { return }
        update(info)
    }

    private var hasPro: Bool { plan.map(isPro) == true }

    /// RevenueCat can answer a moment after the App Store; three more asks
    /// over about seven seconds before the purchase is reported as unconfirmed.
    private func confirm() async throws {
        for pause in [1, 2, 4] {
            try await Task.sleep(for: .seconds(pause))
            await refresh()
            if hasPro { return }
        }
        throw PurchaseIssue.notConfirmed
    }

    private func identify(_ accountId: Id?, attempt: Int) async {
        guard let apiKey else { return }
        do {
            if !Purchases.isConfigured {
                Purchases.configure(with: Configuration.Builder(withAPIKey: apiKey)
                    .with(appUserID: accountId)
                    .with(entitlementVerificationMode: .informational)
                    .build())
                listen()
                learnEnvironment()
            } else if let accountId {
                update(try await Purchases.shared.logIn(accountId).customerInfo)
            } else if !Purchases.shared.isAnonymous {
                update(try await Purchases.shared.logOut())
            }
        } catch {
            plan = nil
            owner = nil
            retry = Task { [weak self] in
                try? await Task.sleep(for: Self.retryDelay(after: attempt))
                guard !Task.isCancelled else { return }
                await self?.identify(accountId, attempt: attempt + 1)
            }
        }
    }

    /// Nil until `identify` has configured the SDK, which traps if used before.
    private var purchases: Purchases? {
        Purchases.isConfigured ? Purchases.shared : nil
    }

    private func learnEnvironment() {
        Task { [weak self] in
            let accepts = await StoreEnvironment.acceptsSandbox()
            self?.acceptsSandbox = accepts
            if let info = self?.lastInfo { self?.update(info) }
        }
    }

    private func listen() {
        listener = Task { [weak self] in
            for await info in Purchases.shared.customerInfoStream { self?.update(info) }
        }
    }

    /// Entitlements whose signature RevenueCat could not verify count for
    /// nothing, so a tampered response cannot unlock Pro; nor does a sandbox
    /// purchase in the App Store's build.
    private func update(_ info: CustomerInfo) {
        lastInfo = info
        owner = Purchases.shared.appUserID
        let counts = { [acceptsSandbox] (entitlement: EntitlementInfo?) in
            entitlement.flatMap { !$0.isSandbox || acceptsSandbox == true ? $0 : nil }
        }
        let team = counts(info.entitlements.active[Self.teamEntitlement])
        let pro = team ?? counts(info.entitlements.active[Self.proEntitlement])
        let verified = info.entitlements.verification != .failed && pro?.verification != .failed
        plan = pro != nil && verified ? (team != nil ? .team : .pro) : .free
        let trialEnd = pro.flatMap { $0.periodType == .trial && $0.willRenew ? $0.expirationDate : nil }
        Task { await TrialReminder.schedule(endingAt: trialEnd) }
    }
}
