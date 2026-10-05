import SyncdayCore
import SyncdayData
import SwiftUI

/// Ticking an event off answers under the finger: the new state shows at once,
/// the write lands locally in the background (sync carries it on later), and the
/// optimistic value steps aside as soon as the stored one catches up. A write
/// that fails puts the tick back.
struct DoneToggle<Content: View>: View {
    private struct Pending: Equatable {
        var mark: MarkOutcome?
        /// A different occurrence starts from what is stored, not from the last one's tap.
        var occurrence: String
    }

    @Environment(AppEnvironment.self) private var environment
    @State private var pending: Pending?
    let segment: DaySegment
    let stored: MarkOutcome?
    @ViewBuilder let content: (_ mark: MarkOutcome?, _ set: @escaping (MarkOutcome?) -> Void) -> Content

    private var mark: MarkOutcome? {
        guard let pending, pending.occurrence == segment.occurrenceKey else { return stored }
        return pending.mark
    }

    var body: some View {
        content(mark, set)
            .onChange(of: stored) { _, now in
                if pending?.mark == now { pending = nil }
            }
    }

    private func set(_ outcome: MarkOutcome?) {
        let attempt = Pending(mark: outcome, occurrence: segment.occurrenceKey)
        pending = outcome == stored ? nil : attempt
        let marks = MarkRepository(environment.database)
        let (ruleId, date) = (segment.ruleId, segment.occurrenceDate)
        Task {
            do {
                if let outcome {
                    try await marks.mark(ruleId, on: date, outcome)
                } else {
                    try await marks.clear(ruleId, on: date)
                }
            } catch {
                if pending == attempt { pending = nil }
            }
        }
    }
}
