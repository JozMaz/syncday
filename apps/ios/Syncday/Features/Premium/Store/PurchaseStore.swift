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

    /// What the store says right now, or nil before it has answered.
    private(set) var plan: Plan?
    /// Off in any build without the RevenueCat key.
    var isEnabled: Bool { apiKey != nil }

    private let apiKey: String?
    private var packages: [String: Package] = [:]
    private var listener: Task<Void, Never>?

    init(apiKey: String? = StoreConfiguration.apiKey) {
        self.apiKey = apiKey
    }

    /// Follows the signed-in account: configures on first use, then logs in or
    /// out as the account changes.
    func identify(_ accountId: Id?) async {
        guard let apiKey else { return }
        do {
            if !Purchases.isConfigured {
                Purchases.configure(with: Configuration.Builder(withAPIKey: apiKey).with(appUserID: accountId).build())
                listen()
            } else if let accountId {
                update(try await Purchases.shared.logIn(accountId).customerInfo)
            } else if !Purchases.shared.isAnonymous {
                update(try await Purchases.shared.logOut())
            }
        } catch {}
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

    /// False when the person backed out of the App Store sheet.
    func purchase(_ offer: PlanOffer) async throws -> Bool {
        guard let purchases, let package = packages[offer.id] else { return false }
        do {
            let result = try await purchases.purchase(package: package)
            update(result.customerInfo)
            return !result.userCancelled
        } catch ErrorCode.purchaseCancelledError {
            return false
        }
    }

    /// Whether the restore found Pro.
    func restore() async throws -> Bool {
        guard let purchases else { return false }
        let info = try await purchases.restorePurchases()
        update(info)
        return plan == .pro
    }

    /// Asks the store again, e.g. after an offer code was redeemed in Apple's sheet.
    func refresh() async {
        guard let info = try? await purchases?.customerInfo(fetchPolicy: .fetchCurrent) else { return }
        update(info)
    }

    /// Nil until `identify` has configured the SDK, which traps if used before.
    private var purchases: Purchases? {
        Purchases.isConfigured ? Purchases.shared : nil
    }

    private func listen() {
        listener = Task { [weak self] in
            for await info in Purchases.shared.customerInfoStream { self?.update(info) }
        }
    }

    private func update(_ info: CustomerInfo) {
        plan = info.entitlements.active[Self.proEntitlement] == nil ? .free : .pro
    }
}
