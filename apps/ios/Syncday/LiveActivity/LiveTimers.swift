import ActivityKit
import SyncdayCore
import SyncdayUI
import Foundation

/// Puts running timers on the Lock Screen and in the Dynamic Island: one for
/// the focus session, one for the event pinned from the Now card. ActivityKit
/// refuses to start one from the background, and Live Activities can be off in
/// Settings; either way the app carries on without.
nonisolated struct LiveTimers: FocusLiveActivity, LockScreenTimers {
    func start(_ timer: FocusTimer) async {
        await show(TimerActivityAttributes.Kind.focus, timer)
    }

    func update(_ timer: FocusTimer) async {
        await show(TimerActivityAttributes.Kind.focus, timer)
    }

    func end() async {
        await show(TimerActivityAttributes.Kind.focus, nil)
    }

    func isShowing(_ kind: LockScreenTimerKind) -> Bool {
        activity(for: TimerActivityAttributes.Kind(kind)) != nil
    }

    func show(_ kind: LockScreenTimerKind, _ timer: LockScreenTimer?) async {
        await show(TimerActivityAttributes.Kind(kind), timer.map(FocusTimer.init))
    }

    func endIfOver(_ kind: LockScreenTimerKind) async {
        guard let activity = activity(for: TimerActivityAttributes.Kind(kind)),
              activity.content.state.pausedLabel == nil, activity.content.state.endsAt <= .now
        else { return }
        await activity.end(nil, dismissalPolicy: .immediate)
    }

    /// Every timer on the Lock Screen, whatever it is for, as the account signs out.
    func endAll() async {
        for activity in ActivityKit.Activity<TimerActivityAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }

    private func show(_ kind: TimerActivityAttributes.Kind, _ timer: FocusTimer?) async {
        let existing = activity(for: kind)
        guard let timer else {
            await existing?.end(nil, dismissalPolicy: .immediate)
            return
        }
        let content = ActivityContent(state: timer, staleDate: timer.pausedLabel == nil ? timer.endsAt : nil)
        if let existing {
            await existing.update(content)
        } else if ActivityAuthorizationInfo().areActivitiesEnabled {
            _ = try? ActivityKit.Activity.request(attributes: TimerActivityAttributes(kind: kind), content: content)
        }
    }

    private func activity(for kind: TimerActivityAttributes.Kind) -> ActivityKit.Activity<TimerActivityAttributes>? {
        ActivityKit.Activity<TimerActivityAttributes>.activities.first { $0.attributes.kind == kind && $0.activityState == .active }
    }
}

private extension TimerActivityAttributes.Kind {
    init(_ kind: LockScreenTimerKind) {
        switch kind {
        case .event: self = .event
        case .focus: self = .focus
        }
    }
}

private extension FocusTimer {
    init(_ timer: LockScreenTimer) {
        self.init(
            title: timer.title, label: timer.label, symbol: timer.symbol, color: timer.color, startsAt: timer.startsAt,
            endsAt: timer.endsAt
        )
    }
}
