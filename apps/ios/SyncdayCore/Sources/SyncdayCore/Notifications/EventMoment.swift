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

/// When an occurrence begins, for saying what comes next.
struct EventStart {
    var key: String
    var date: LocalDate
    var title: String
    var startMinute: Minutes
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

/// One notification per moment. Only the latest stays on the phone, so each
/// says everything due then and what follows later that day.
func mergeMoments(_ reminders: [EventReminder], upcoming: [EventStart]) -> [PlannedNotification] {
    let starts = upcoming.sorted { $0.startAt < $1.startAt }
    return Dictionary(grouping: reminders, by: \.fireAt).values.map { group in
        let ordered = group.sorted(by: leadsBefore)
        let lead = ordered[0]
        let keys = Set(group.map(\.occurrence.key))

        var lines = ["\(describe(lead.offsetMin, lead.anchor)) · \(formatMinutes(lead.occurrence.startMinute))"]
        lines += ordered.dropFirst().map { "\($0.title) · \(describe($0.offsetMin, $0.anchor))" }
        let next = starts.first {
            $0.startAt >= lead.fireAt && $0.date == lead.occurrence.date && !keys.contains($0.key)
        }
        if let next {
            let time = formatMinutes(next.startMinute)
            lines.append(String(localized: "Next: \(next.title) · \(time)", comment: "Event reminder: what follows, e.g. Next: Lunch · 12:00"))
        }

        return PlannedNotification(
            id: "\(lead.occurrence.key):\(lead.anchor.rawValue):\(lead.offsetMin)",
            kind: .event,
            fireAt: lead.fireAt,
            title: lead.title,
            body: lines.joined(separator: "\n"),
            data: [
                "ruleId": lead.occurrence.ruleId,
                "date": lead.occurrence.date.description,
                "occurrenceKey": lead.occurrence.key,
                "activityId": lead.occurrence.activityId,
            ],
            slot: eventSlot
        )
    }
}
