#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation
import GRDB

/// `SYNCDAY_DEMO_SHEET=focus:event` opens focus on the first activity as if from
/// an event ending in 75 minutes. `SYNCDAY_DEMO_FOCUS` starts a session first:
/// `running`, `paused`, `break` or `noBreaks`; without it the stored session is
/// cleared, so every launch starts fresh.
enum DemoFocus {
    static func seed(_ target: String, _ database: AppDatabase) async throws -> FocusSeed? {
        guard target == "event" else { return nil }
        let activity = try await database.reader.read { db in try ActivityRepository.active().fetchOne(db) }
        guard let activity else { return nil }
        let endsAt = Date.now.addingTimeInterval(75 * 60)
        return FocusSeed(ruleId: newId(), activityId: activity.id, title: activity.name, endsAt: endsAt)
    }

    static func prepare() {
        RunningFocusStore(UserDefaultsStore(suiteName: AppEnvironment.appGroup)).write(session(now: .now))
    }

    private static func session(now: Date) -> RunningFocus? {
        let classic = FocusConfig(focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4)
        let state: FocusState
        switch DemoMode.value("SYNCDAY_DEMO_FOCUS") {
        case "running": state = FocusState.start(classic, now: now.addingTimeInterval(-25 * 60 - 5 * 60 - 7 * 60))
        case "paused": state = FocusState.start(classic, now: now.addingTimeInterval(-9 * 60)).paused(now: now)
        case "break": state = FocusState.start(classic, now: now.addingTimeInterval(-26 * 60))
        case "noBreaks": state = FocusState.start(.continuous(60), now: now.addingTimeInterval(-12 * 60))
        default: return nil
        }
        return RunningFocus(state: state.advanced(now: now), title: "Deep work", symbol: "laptopcomputer", color: .blue)
    }
}
#endif
