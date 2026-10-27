import Foundation

/// One configured reminder for one occurrence, before those falling on the
/// same moment are merged.
struct EventReminder {
    var occurrence: Occurrence
    var title: String
    var startAt: Date
    var anchor: ReminderAnchor
    var offsetMin: Int
    var fireAt: Date
}

/// When an occurrence begins, for saying what starts with it and what comes next.
struct EventStart {
    var occurrence: Occurrence
    var title: String
    var startAt: Date
}

private func describe(_ offsetMin: Int, _ anchor: ReminderAnchor) -> String {
    let magnitude = abs(offsetMin)
    if offsetMin == 0 {
        return anchor == .start
            ? String(localized: "Starting now", comment: "Event reminder") : String(localized: "Ending now", comment: "Event reminder")
    }
    if magnitude >= 60 {
        let hours = jsRound(Double(magnitude) / 60)
        switch (offsetMin < 0, anchor) {
        case (true, .start): return String(localized: "Starts in \(hours) h", comment: "Event reminder, hours")
        case (true, .end): return String(localized: "Ends in \(hours) h", comment: "Event reminder, hours")
        case (false, .start): return String(localized: "Started \(hours) h ago", comment: "Event reminder, hours")
        case (false, .end): return String(localized: "Ended \(hours) h ago", comment: "Event reminder, hours")
        }
    }
    switch (offsetMin < 0, anchor) {
    case (true, .start): return String(localized: "Starts in \(magnitude) min", comment: "Event reminder, minutes")
    case (true, .end): return String(localized: "Ends in \(magnitude) min", comment: "Event reminder, minutes")
    case (false, .start): return String(localized: "Started \(magnitude) min ago", comment: "Event reminder, minutes")
    case (false, .end): return String(localized: "Ended \(magnitude) min ago", comment: "Event reminder, minutes")
    }
}

/// What is starting leads over what is ending, then the earlier block.
private func leadsBefore(_ a: EventReminder, _ b: EventReminder) -> Bool {
    if a.anchor != b.anchor { return a.anchor == .start }
    if a.startAt != b.startAt { return a.startAt < b.startAt }
    return a.occurrence.key < b.occurrence.key
}

/// Blocks that start together in a steady order, so each reminder for that
/// moment names the same one first.
private func startsBefore(_ a: EventStart, _ b: EventStart) -> Bool {
    if a.startAt != b.startAt { return a.startAt < b.startAt }
    if a.title != b.title { return a.title < b.title }
    return a.occurrence.key < b.occurrence.key
}

/// One notification per moment. Only the latest stays on the phone, so each
/// says everything due then and what follows later that day. Reminders for
/// blocks that start together read as one countdown, whichever of them fired.
func mergeMoments(_ reminders: [EventReminder], upcoming: [EventStart]) -> [PlannedNotification] {
    let starts = upcoming.sorted(by: startsBefore)
    return Dictionary(grouping: reminders, by: \.fireAt).values.map { moment($0, starts) }
}

private func moment(_ group: [EventReminder], _ starts: [EventStart]) -> PlannedNotification {
    let ordered = group.sorted(by: leadsBefore)
    let lead = ordered[0]
    let together = lead.anchor == .start ? starts.filter { $0.startAt == lead.startAt } : []
    let head = together.first ?? EventStart(occurrence: lead.occurrence, title: lead.title, startAt: lead.startAt)
    let startingTogether = Set(together.map(\.occurrence.key))

    var lines = ["\(describe(lead.offsetMin, lead.anchor)) · \(formatMinutes(lead.occurrence.startMinute))"]
    lines += ordered.dropFirst()
        .filter { !startingTogether.contains($0.occurrence.key) }
        .map { "\($0.title) · \(describe($0.offsetMin, $0.anchor))" }
    let alongside = together.dropFirst().map(\.title)
    if !alongside.isEmpty {
        let names = alongside.formatted(.list(type: .and))
        lines.append(String(localized: "At the same time: \(names)", comment: "Event reminder: other blocks starting at the same moment, e.g. At the same time: Gym and Lunch"))
    }

    let mentioned = startingTogether.union(group.map(\.occurrence.key))
    let next = starts.first { start in
        guard start.occurrence.date == lead.occurrence.date, !mentioned.contains(start.occurrence.key) else { return false }
        return lead.anchor == .start ? start.startAt > lead.startAt : start.startAt >= lead.fireAt
    }
    if let next {
        let time = formatMinutes(next.occurrence.startMinute)
        lines.append(String(localized: "Next: \(next.title) · \(time)", comment: "Event reminder: what follows, e.g. Next: Lunch · 12:00"))
    }

    return PlannedNotification(
        id: "\(lead.occurrence.key):\(lead.anchor.rawValue):\(lead.offsetMin)",
        kind: .event,
        fireAt: lead.fireAt,
        title: head.title,
        body: lines.joined(separator: "\n"),
        data: [
            "ruleId": head.occurrence.ruleId,
            "date": head.occurrence.date.description,
            "occurrenceKey": head.occurrence.key,
            "activityId": head.occurrence.activityId,
        ],
        slot: eventSlot
    )
}
