import Foundation

private func message(_ next: FocusStep?) -> (title: String, body: String) {
    guard let next else {
        return (
            String(localized: "Session complete", comment: "Focus notification title"),
            String(localized: "Nice work. Time to step away for a bit.", comment: "Focus notification")
        )
    }
    if next.phase == .focus {
        return (
            String(localized: "Break over", comment: "Focus notification title"),
            String(localized: "Round \(next.round): back to it.", comment: "Focus notification; the number of the focus round starting")
        )
    }
    let body = next.phase == .longBreak
        ? String(localized: "Take a \(next.minutes) min long break.", comment: "Focus notification")
        : String(localized: "Take a \(next.minutes) min break.", comment: "Focus notification")
    return (String(localized: "Focus done", comment: "Focus notification title"), body)
}

/// The next step changes of a running session; nothing while it is paused.
public func planFocusNotifications(_ state: FocusState?, now: Date, limit: Int = 2) -> [PlannedNotification] {
    guard let state, !state.isPaused else { return [] }
    let steps = state.config.steps
    let startedAt = String(epochMilliseconds(state.startedAt))
    var out: [PlannedNotification] = []

    var endsAt = state.stepEndsAt
    var step = state.step
    while step < steps.count && out.count < limit {
        defer { step += 1 }
        if step > state.step { endsAt = endsAt.addingTimeInterval(steps[step].length) }
        if endsAt <= now { continue }
        let text = message(step + 1 < steps.count ? steps[step + 1] : nil)
        out.append(PlannedNotification(
            id: "focus:\(startedAt):\(step)",
            kind: .focus,
            fireAt: endsAt,
            title: text.title,
            body: text.body,
            data: ["focus": startedAt]
        ))
    }
    return out
}
