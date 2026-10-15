import SyncdayCore
import Foundation

/// One way to buy Pro, as the paywall shows it. Built from the store's package
/// so views never touch RevenueCat types.
struct PlanOffer: Identifiable, Hashable {
    enum Kind: Int, Comparable {
        case annual, monthly, lifetime, other

        static func < (lhs: Kind, rhs: Kind) -> Bool { lhs.rawValue < rhs.rawValue }
    }

    /// Pro, or Team: Pro with groups of up to 50.
    enum Tier: Hashable {
        case pro, team

        /// Team products have "team" in their App Store id (`syncday.team.monthly`);
        /// Pro's are `syncday_pro_…`.
        init(productId: String) {
            self = productId.localizedCaseInsensitiveContains("team") ? .team : .pro
        }

        var plan: Plan { self == .team ? .team : .pro }
    }

    let id: String
    let productId: String
    let kind: Kind
    let storeTitle: String
    let price: Decimal
    let priceString: String
    /// The store's currency and locale, so sums of this price read the way
    /// the store writes it.
    let currencyCode: String?
    let priceLocale: Locale
    /// A free introductory period on the product, whether or not this person
    /// can still take it.
    let freeTrial: BillingPeriod?

    var tier: Tier { Tier(productId: productId) }
}

extension PlanOffer {
    /// What a year comes to each month, for "Just 83 Kč a month".
    var perMonthString: String? {
        kind == .annual ? amount(price / 12) : nil
    }

    func amount(_ value: Decimal) -> String? {
        currencyCode.map { storePrice(value, beside: price, currencyCode: $0, locale: priceLocale) }
    }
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
        guard yearlySavingPercent != nil, let monthly = first(where: { $0.kind == .monthly }) else { return nil }
        return monthly.amount(monthly.price * 12)
    }
}
