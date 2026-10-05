import Foundation

private func message(_ next: FocusStep?) -> (title: String, body: String) {
    guard let next else { return ("Session complete", "Nice work. Time to step away for a bit.") }
    if next.phase == .focus { return ("Break over", "Round \(next.round): back to it.") }
    let kind = next.phase == .longBreak ? "long break" : "break"
    return ("Focus done", "Take a \(next.minutes) min \(kind).")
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
