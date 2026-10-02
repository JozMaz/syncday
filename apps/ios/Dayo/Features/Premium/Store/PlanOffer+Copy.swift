import DayoCore
import Foundation

extension PlanOffer {
    var title: String {
        switch kind {
        case .annual: String(localized: "Yearly")
        case .monthly: String(localized: "Monthly")
        case .lifetime: String(localized: "Lifetime")
        case .other: storeTitle
        }
    }

    /// The line under the title when there is no trial to describe.
    var detail: String? {
        switch kind {
        case .annual: pricePerMonthString.map { String(localized: "Just \($0) a month") }
        case .lifetime: String(localized: "Pay once, keep it forever")
        case .monthly, .other: nil
        }
    }

    /// "€29.99 a year": what the plan costs once the trial is over.
    var priceAfterTrial: String {
        switch kind {
        case .annual: String(localized: "\(priceString) a year")
        case .monthly: String(localized: "\(priceString) a month")
        case .lifetime, .other: priceString
        }
    }
}

extension TrialLength {
    /// Reads "7-day", for "Start 7-day free trial".
    var length: String {
        switch self {
        case .days(let days): String(localized: "\(days)-day")
        case .months(let months): String(localized: "\(months)-month")
        }
    }

    /// Reads "7 days", for "Free for 7 days".
    var span: String {
        switch self {
        case .days(let days): String(localized: "\(days) days")
        case .months(1): String(localized: "1 month")
        case .months(let months): String(localized: "\(months) months")
        }
    }
}
