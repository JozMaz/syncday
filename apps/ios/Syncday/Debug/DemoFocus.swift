#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation
import GRDB

/// `SYNCDAY_DEMO_SHEET=focus:event` opens focus on the first activity as if from
/// an event ending in 75 minutes, and `focus:now` what the Now card's Focus pill
/// opens for the block on at `SYNCDAY_DEMO_MINUTE`. `SYNCDAY_DEMO_FOCUS` starts a session first:
/// `running`, `paused`, `break` or `noBreaks`; without it the stored session is
/// cleared, so every launch starts fresh.
enum DemoFocus {
    static func seed(_ target: String, _ database: AppDatabase) async throws -> FocusSeed? {
        if target == "now" { return try await now(database) }
        guard target == "event" else { return nil }
        let activity = try await database.reader.read { db in try ActivityRepository.active().fetchOne(db) }
        guard let activity else { return nil }
        let endsAt = Date.now.addingTimeInterval(75 * 60)
        return FocusSeed(ruleId: newId(), activityId: activity.id, title: activity.name, endsAt: endsAt)
    }

    /// The latest-starting block on at the pinned minute, ending as long after now as it does after that minute.
    private static func now(_ database: AppDatabase) async throws -> FocusSeed? {
        let minute = DemoMode.value("SYNCDAY_DEMO_MINUTE").flatMap(Int.init) ?? minuteOfDay(in: .current)
        return try await database.reader.read { db in
            let snapshot = try DaySnapshot.fetch(db, on: today(in: .current))
            let on = snapshot.segments.filter { $0.startMinute <= minute && minute < $0.endMinute }
            guard let segment = on.max(by: { $0.startMinute < $1.startMinute }) else { return nil }
            return FocusSeed(
                ruleId: segment.ruleId, activityId: segment.activityId, title: snapshot.title(of: segment) ?? "",
                endsAt: Date.now.addingTimeInterval(Double(segment.endMinute - minute) * 60)
            )
        }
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
