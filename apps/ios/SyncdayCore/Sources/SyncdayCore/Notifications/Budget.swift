/// Slots reserved for everything that is not an event reminder. Events take
/// whatever is left, including any reserved slot that went unused, so a person
/// who tracks no habits loses nothing.
public let reservedSlots: [NotificationKind: Int] = [.habit: 8, .digest: 2, .focus: 2, .nudge: 7]

private func byTime(_ notes: [PlannedNotification]) -> [PlannedNotification] {
    notes.sorted { $0.fireAt < $1.fireAt }
}

public func mergePlans(
    _ plans: [NotificationKind: [PlannedNotification]], total: Int = scheduleBudget
) -> [PlannedNotification] {
    let reserved = NotificationKind.allCases.flatMap { kind -> [PlannedNotification] in
        guard let slots = reservedSlots[kind] else { return [] }
        return Array(byTime(plans[kind] ?? []).prefix(slots))
    }
    let kept = Array(byTime(reserved).prefix(max(0, total)))
    let events = byTime(plans[.event] ?? []).prefix(max(0, total - kept.count))
    return byTime(kept + events)
}
