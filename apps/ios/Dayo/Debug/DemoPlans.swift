#if DEBUG
import DayoCore
import Foundation

/// Demo mode has no store to ask, so the paywall shows the real Czech prices
/// instead. `DAYO_DEMO_PLANS=trial` gives the yearly plan a week's free trial
/// this person can still take.
enum DemoPlans {
    static var offers: [PlanOffer]? {
        guard DemoMode.isOn else { return nil }
        return [
            offer("yearly", .annual, price: 999, trial: hasTrial ? BillingPeriod(value: 1, unit: .week) : nil),
            offer("monthly", .monthly, price: 119, trial: nil),
        ]
    }

    static var eligible: Set<String> { hasTrial ? ["dayo.pro.yearly"] : [] }

    private static var hasTrial: Bool { DemoMode.value("DAYO_DEMO_PLANS") == "trial" }

    private static func offer(_ name: String, _ kind: PlanOffer.Kind, price: Decimal, trial: BillingPeriod?) -> PlanOffer {
        let locale = Locale(identifier: "cs_CZ")
        return PlanOffer(
            id: name, productId: "dayo.pro.\(name)", kind: kind, storeTitle: name, price: price,
            priceString: price.formatted(.currency(code: "CZK").locale(locale).precision(.fractionLength(0))),
            currencyCode: "CZK", priceLocale: locale, freeTrial: trial
        )
    }
}
#endif
