import Foundation
/// Litres to at most two decimals, without trailing zeros, as `Math.round(v * 100) / 100` prints.
private func litres(_ millilitres: Int) -> String {
    let hundredths = jsRound(Double(millilitres) / 10)
    let whole = floorDiv(hundredths, 100)
    let fraction = hundredths - whole * 100
    if fraction == 0 { return "\(whole)" }
    var digits = fraction < 10 ? "0\(fraction)" : "\(fraction)"
    if digits.hasSuffix("0") { digits.removeLast() }
    return "\(whole).\(digits)"
}

public func formatAmount(_ amount: Int, _ unit: HabitUnit, locale: Locale = .current) -> String {
    let number = amount.formatted(.number.locale(locale))
    switch unit {
    case .ml:
        guard amount >= 1000 else { return String(localized: "\(number) ml", comment: "A habit amount in millilitres") }
        let value = litres(amount).replacingOccurrences(of: ".", with: locale.decimalSeparator ?? ".")
        return String(localized: "\(value) L", comment: "A habit amount in litres, e.g. 1.5 L")
    case .steps: return String(localized: "\(amount) steps", comment: "A habit amount")
    case .min: return String(localized: "\(number) min", comment: "A habit amount in minutes")
    case .pages: return String(localized: "\(amount) pages", comment: "A habit amount")
    case .times: return "\(number)×"
    }
}

/// The label on a quick-log button or a notification action.
public func formatStep(_ step: Int, _ unit: HabitUnit) -> String {
    "+\(formatAmount(step, unit))"
}
