import DayoCore
import RevenueCat

extension PlanOffer {
    init(_ package: Package) {
        let product = package.storeProduct
        let intro = product.introductoryDiscount.flatMap { $0.paymentMode == .freeTrial ? $0 : nil }
        self.init(
            id: package.identifier,
            productId: product.productIdentifier,
            kind: Kind(package.packageType),
            storeTitle: product.localizedTitle,
            price: product.price,
            priceString: product.localizedPriceString,
            currencyCode: product.currencyCode,
            pricePerMonthString: product.localizedPricePerMonth,
            freeTrial: intro.map { BillingPeriod($0.subscriptionPeriod) }
        )
    }
}

private extension PlanOffer.Kind {
    init(_ type: PackageType) {
        switch type {
        case .annual: self = .annual
        case .monthly: self = .monthly
        case .lifetime: self = .lifetime
        default: self = .other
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
