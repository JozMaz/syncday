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
    /// The store's currency, so sums of this price read the way the store writes it.
    let currencyCode: String?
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

    /// Twelve monthly payments, struck through beside the yearly price so the
    /// saving reads at a glance.
    var twelveMonthsString: String? {
        guard yearlySavingPercent != nil, let monthly = first(where: { $0.kind == .monthly }),
              let code = monthly.currencyCode
        else { return nil }
        return (monthly.price * 12).formatted(.currency(code: code).precision(.fractionLength(0...2)))
    }
}
