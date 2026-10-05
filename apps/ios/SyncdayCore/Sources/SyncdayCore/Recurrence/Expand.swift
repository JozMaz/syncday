public struct DateRange: Hashable, Sendable {
    public var from: LocalDate
    public var to: LocalDate

    public init(from: LocalDate, to: LocalDate) {
        self.from = from
        self.to = to
    }
}

private func indexOverrides(_ overrides: [OccurrenceOverride]) -> [String: OccurrenceOverride] {
    var index: [String: OccurrenceOverride] = [:]
    for override in overrides where !override.isDeleted {
        index[overrideKey(override.ruleId, override.occurrenceDate)] = override
    }
    return index
}

/// A block starting on the day before the window can still overlap it (Sleep at
/// 22:00 reaching into the next morning), so scanning must begin early enough to
/// catch the longest possible spill.
private func spillDays(_ rules: [ScheduleRule], _ overrides: [OccurrenceOverride]) -> Int {
    let longest = max(rules.map(\.durationMin).max() ?? 0, overrides.compactMap(\.durationMin).max() ?? 0)
    return (longest + minutesPerDay - 1) / minutesPerDay
}

private func buildOccurrence(_ rule: ScheduleRule, _ date: LocalDate, _ override: OccurrenceOverride?) -> Occurrence? {
    if override?.status == .cancelled { return nil }
    return Occurrence(
        key: occurrenceKey(rule.id, date),
        ruleId: rule.id,
        activityId: override?.activityId ?? rule.activityId,
        date: date,
        startMinute: override?.startMinute ?? rule.startMinute,
        durationMin: override?.durationMin ?? rule.durationMin,
        title: override?.title ?? rule.title,
        notes: override?.notes ?? rule.notes,
        priority: override?.priority ?? rule.priority,
        isOverridden: override != nil,
        groupId: rule.groupId,
        authorId: rule.authorId,
        assigneeId: rule.assigneeId
    )
}

private func overlaps(_ occurrence: Occurrence, _ range: DateRange) -> Bool {
    let start = range.from.days(to: occurrence.date) * minutesPerDay + occurrence.startMinute
    let end = start + occurrence.durationMin
    let rangeEnd = (range.from.days(to: range.to) + 1) * minutesPerDay
    return end > 0 && start < rangeEnd
}

public func expandRules(_ rules: [ScheduleRule], _ overrides: [OccurrenceOverride], in range: DateRange) -> [Occurrence] {
    guard range.from <= range.to else { return [] }
    let active = rules.filter { !$0.isDeleted }
    let overrideIndex = indexOverrides(overrides)
    let scanFrom = range.from.adding(days: -spillDays(active, overrides))
    var out: [Occurrence] = []
    for date in scanFrom.dates(through: range.to) {
        for rule in active where rule.occurs(on: date) {
            let occurrence = buildOccurrence(rule, date, overrideIndex[overrideKey(rule.id, date)])
            if let occurrence, overlaps(occurrence, range) { out.append(occurrence) }
        }
    }
    return out.sorted { ($0.date, $0.startMinute) < ($1.date, $1.startMinute) }
}

public func expandDay(_ rules: [ScheduleRule], _ overrides: [OccurrenceOverride], on date: LocalDate) -> [Occurrence] {
    expandRules(rules, overrides, in: DateRange(from: date, to: date))
}
