import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct NowCard: View {
    let snapshot: NowSnapshot
    let moment: Moment
    let day: DaySnapshot
    let dayComplete: Bool
    /// The block under way the user brought to the front, while it still runs.
    @State private var chosen: String?

    var body: some View {
        let shown = focused
        Group {
            if let current = shown.current {
                DoneToggle(segment: current, stored: day.mark(of: current)) { mark, setMark in
                    NowRunning(snapshot: shown, current: current, moment: moment, day: day, done: mark == .done, toggleDone: {
                        setMark(mark == .done ? nil : .done)
                    }, choose: { chosen = $0.key })
                }
            } else {
                NowIdle(next: snapshot.next.map { _ in NextUp(snapshot: snapshot, day: day) }, dayComplete: dayComplete)
            }
        }
        .animation(.smooth, value: shown.current?.key)
        .glassCard()
    }

    private var focused: NowSnapshot {
        guard let pick = snapshot.running.first(where: { $0.key == chosen }) else { return snapshot }
        return snapshot.focused(on: pick, at: moment)
    }
}
