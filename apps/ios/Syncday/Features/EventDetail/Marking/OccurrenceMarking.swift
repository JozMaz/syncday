import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Hold to finish, or skip; once marked, the same spot says so and offers the
/// way back. Marks are private, so anyone who can see the event can mark it.
struct OccurrenceMarking: View {
    @Environment(AppEnvironment.self) private var environment
    let occurrence: Occurrence
    let mark: MarkOutcome?
    let ramp: Ramp

    var body: some View {
        ZStack {
            if let mark {
                MarkedState(ramp: ramp, done: mark == .done, undo: { write(nil) })
                    .transition(.blurReplace)
            } else {
                HoldToComplete(ramp: ramp, complete: { write(.done) }, skip: { write(.skipped) })
                    .transition(.blurReplace)
            }
        }
        .animation(.smooth, value: mark)
        // Here rather than on the buttons, which are gone by the time the mark lands.
        .sensoryFeedback(trigger: mark) { _, now in now == .done ? .success : .selection }
    }

    private func write(_ outcome: MarkOutcome?) {
        let marks = MarkRepository(environment.database)
        let (ruleId, date) = (occurrence.ruleId, occurrence.date)
        Task {
            if let outcome {
                try? await marks.mark(ruleId, on: date, outcome)
            } else {
                try? await marks.clear(ruleId, on: date)
            }
        }
    }
}
