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

public func formatAmount(_ amount: Int, _ unit: HabitUnit) -> String {
    switch unit {
    case .ml: amount >= 1000 ? "\(litres(amount)) L" : "\(amount) ml"
    case .steps: "\(amount) steps"
    case .min: "\(amount) min"
    case .pages: "\(amount) pages"
    case .times: "\(amount)×"
    }
}

/// The label on a quick-log button or a notification action.
public func formatStep(_ step: Int, _ unit: HabitUnit) -> String {
    "+\(formatAmount(step, unit))"
}
