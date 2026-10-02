import DayoCore
import Foundation

/// One way to buy Pro, as the paywall shows it. Built from the store's package
/// so views never touch RevenueCat types.
struct PlanOffer: Identifiable, Hashable {
    enum Kind: Int, Comparable {
        case annual, monthly, lifetime, other

        static func < (lhs: Kind, rhs: Kind) -> Bool { lhs.rawValue < rhs.rawValue }
    }

    let id: String
    let productId: String
    let kind: Kind
    let storeTitle: String
    let price: Decimal
    let priceString: String
    let pricePerMonthString: String?
    /// A free introductory period on the product, whether or not this person
    /// can still take it.
    let freeTrial: BillingPeriod?
}

extension [PlanOffer] {
    /// What a year saves over twelve months, when both are on offer.
    var yearlySavingPercent: Int? {
        guard let yearly = first(where: { $0.kind == .annual }), let monthly = first(where: { $0.kind == .monthly }) else {
            return nil
        }
        return yearlySaving(yearly: yearly.price, monthly: monthly.price)
    }
}
