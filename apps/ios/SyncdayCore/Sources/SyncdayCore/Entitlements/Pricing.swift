import Foundation

/// A stretch of a subscription as the store describes it: "1 week", "3 months".
public struct BillingPeriod: Hashable, Sendable {
    public enum Unit: Hashable, Sendable { case day, week, month, year }

    public let value: Int
    public let unit: Unit

    public init(value: Int, unit: Unit) {
        self.value = value
        self.unit = unit
    }

    /// Weeks read as days and years as months, the way a trial is usually told.
    public var trialLength: TrialLength {
        switch unit {
        case .day: .days(value)
        case .week: .days(value * 7)
        case .month: .months(value)
        case .year: .months(value * 12)
        }
    }
}

public enum TrialLength: Hashable, Sendable {
    case days(Int)
    case months(Int)
}

extension BillingPeriod {
    /// Roughly how long, for picking the longest of several trials.
    public var days: Int {
        switch unit {
        case .day: value
        case .week: value * 7
        case .month: value * 30
        case .year: value * 365
        }
    }
}

/// What a year saves over twelve months, as a whole percentage; nil when the
/// saving is too small to be worth a badge.
public func yearlySaving(yearly: Decimal, monthly: Decimal) -> Int? {
    guard monthly > 0 else { return nil }
    let saving = 1 - NSDecimalNumber(decimal: yearly / (monthly * 12)).doubleValue
    return saving > 0.05 ? Int((saving * 100).rounded()) : nil
}

/// An amount in the store's currency, written the way the store writes its
/// prices: in whole units beside a whole price ("83 Kč" next to "999 Kč"),
/// to the cent beside one with cents ("€2.50" next to "€29.99").
public func storePrice(_ amount: Decimal, beside price: Decimal, currencyCode: String, locale: Locale) -> String {
    var source = price
    var whole = Decimal()
    NSDecimalRound(&whole, &source, 0, .plain)
    let digits = whole == price ? 0 : 2
    return amount.formatted(.currency(code: currencyCode).locale(locale).precision(.fractionLength(digits)))
}
