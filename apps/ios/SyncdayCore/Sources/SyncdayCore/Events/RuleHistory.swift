/// Far enough back to reach the last `limit` occurrences at the rule's pace.
private func lookbackDays(_ rule: ScheduleRule, limit: Int) -> Int {
    let pace = switch rule.freq {
    case .none: 0
    case .daily: 1
    case .weekly: 7
    case .monthly: 31
    }
    return pace * rule.interval * limit
}

/// The last dozen times a repeating event came round and how the run is going;
/// nil for a one-off, which has no run to speak of.
public func ruleHistory(
    _ rule: ScheduleRule, _ overrides: [OccurrenceOverride], _ marks: MarkIndex, _ now: Moment, limit: Int = 12
) -> OccurrenceHistory? {
    guard rule.freq != .none else { return nil }
    let range = DateRange(from: now.date.adding(days: -lookbackDays(rule, limit: limit)), to: now.date)
    let occurrences = expandRules([rule], overrides, in: range).filter { $0.ruleId == rule.id }
    return occurrenceHistory(occurrences, marks, now, limit: limit)
}
