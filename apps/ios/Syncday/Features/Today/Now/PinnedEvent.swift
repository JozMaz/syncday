import GRDB
import SyncdayCore
import SyncdayData
import SwiftUI

/// The event the Lock Screen timer is pinned for, remembered so that marking
/// it done or skipped, here or on another device, or its end passing, takes
/// the timer down instead of leaving it on the Lock Screen.
enum PinnedEvent {
    static let key = "lockScreen.event"

    static func id(_ segment: DaySegment) -> String {
        "\(segment.ruleId)|\(segment.occurrenceDate)"
    }

    /// Whether the occurrence pinned under `id` has been marked done or skipped.
    nonisolated static func isMarked(_ id: String, _ db: Database) throws -> Bool {
        let parts = id.split(separator: "|").map(String.init)
        guard parts.count == 2, let date = LocalDate(parsing: parts[1]) else { return false }
        return try MarkRepository.active()
            .filter(Column("ruleId") == parts[0] && Column("occurrenceDate") == date)
            .fetchCount(db) > 0
    }
}

extension View {
    /// Keeps the pinned event's Lock Screen timer only while it is still to be done.
    func pinnedEventWatch() -> some View {
        modifier(PinnedEventWatch())
    }
}

private struct PinnedEventWatch: ViewModifier {
    @Environment(\.lockScreenTimers) private var timers
    @Environment(\.scenePhase) private var scenePhase
    @AppStorage(PinnedEvent.key) private var pinned = ""
    @State private var marked = false

    func body(content: Content) -> some View {
        content
            .live($marked, id: pinned) { [pinned] db in
                pinned.isEmpty ? false : try PinnedEvent.isMarked(pinned, db)
            }
            .onChange(of: marked) { _, isMarked in
                if isMarked { Task { await takeDown() } }
            }
            .onChange(of: scenePhase, initial: true) { _, phase in
                guard phase == .active else { return }
                Task {
                    await timers.endIfOver(.event)
                    if !timers.isShowing(.event) { pinned = "" }
                }
            }
    }

    private func takeDown() async {
        await timers.show(.event, nil)
        pinned = ""
    }
}
