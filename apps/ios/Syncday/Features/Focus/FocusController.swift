import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// Runs one focus session. The session itself lives in the store, so it
/// carries on while the app is closed and is caught up on when it comes back;
/// what it produced is recorded once it ends.
@Observable
final class FocusController {
    private(set) var running: RunningFocus?
    private let store: RunningFocusStore
    private let sessions: FocusSessionRepository
    private let liveActivity: any FocusLiveActivity
    private let reminders: any FocusReminders

    init(
        store: RunningFocusStore, sessions: FocusSessionRepository,
        liveActivity: any FocusLiveActivity, reminders: any FocusReminders
    ) {
        self.store = store
        self.sessions = sessions
        self.liveActivity = liveActivity
        self.reminders = reminders
        running = store.read()
    }

    func start(_ meta: FocusMeta, config: FocusConfig, now: Date = .now) {
        commit(meta.running(FocusState.start(config, now: now)))
    }

    func pause(now: Date = .now) { change { $0.paused(now: now) } }
    func resume(now: Date = .now) { change { $0.resumed(now: now) } }
    func skip(now: Date = .now) { change { $0.skipped(now: now) } }

    func stop(now: Date = .now) {
        if let running { finish(running, now: now) }
    }

    /// Rolls through steps that ran out while the app was away, and ends a
    /// session that finished meanwhile.
    func catchUp(now: Date = .now) {
        guard let current = store.read() else {
            running = nil
            return
        }
        let state = current.state.advanced(now: now)
        if state.isFinished(now: now) {
            finish(current.with(state), now: now)
        } else if state != current.state || current != running {
            commit(current.with(state))
        }
    }

    private func change(_ next: (FocusState) -> FocusState) {
        if let running { commit(running.with(next(running.state))) }
    }

    private func finish(_ focus: RunningFocus, now: Date) {
        let record = FocusRecord(
            activityId: focus.activityId,
            ruleId: focus.ruleId,
            date: today(in: .current, now: focus.state.startedAt),
            startedAt: timestamp(focus.state.startedAt),
            minutes: focus.state.focusedMinutes(now: now)
        )
        commit(nil)
        Task { [sessions] in try? await sessions.record(record) }
    }

    private func commit(_ next: RunningFocus?) {
        let wasRunning = running != nil
        store.write(next)
        running = next
        Task { [liveActivity, reminders] in
            switch (wasRunning, next) {
            case (false, let next?): await liveActivity.start(next.timer)
            case (true, let next?): await liveActivity.update(next.timer)
            case (true, nil): await liveActivity.end()
            case (false, nil): break
            }
            await reminders.reschedule(for: next)
        }
    }
}
