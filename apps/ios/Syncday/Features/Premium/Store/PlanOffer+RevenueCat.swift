import SyncdayCore
import Foundation
import RevenueCat

extension PlanOffer {
    init(_ package: Package) {
        let product = package.storeProduct
        let intro = product.introductoryDiscount.flatMap { $0.paymentMode == .freeTrial ? $0 : nil }
        self.init(
            id: package.identifier,
            productId: product.productIdentifier,
            kind: Kind(package.packageType, period: product.subscriptionPeriod),
            storeTitle: product.localizedTitle,
            price: product.price,
            priceString: product.localizedPriceString,
            currencyCode: product.currencyCode,
            priceLocale: product.priceFormatter?.locale ?? .current,
            freeTrial: intro.map { BillingPeriod($0.subscriptionPeriod) }
        )
    }
}

private extension PlanOffer.Kind {
    /// Team packages are custom ones, so their length comes from the product itself.
    init(_ type: PackageType, period: SubscriptionPeriod?) {
        switch type {
        case .annual: self = .annual
        case .monthly: self = .monthly
        case .lifetime: self = .lifetime
        default:
            switch (period?.unit, period?.value) {
            case (.year, 1): self = .annual
            case (.month, 1): self = .monthly
            default: self = .other
            }
        }
    }
}

private extension BillingPeriod {
    init(_ period: SubscriptionPeriod) {
        let unit: Unit = switch period.unit {
        case .day: .day
        case .week: .week
        case .month: .month
        case .year: .year
        @unknown default: .month
        }
        self.init(value: period.value, unit: unit)
    }
}
