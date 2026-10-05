import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct NowCard: View {
    let snapshot: NowSnapshot
    let day: DaySnapshot
    let dayComplete: Bool

    var body: some View {
        Group {
            if let current = snapshot.current {
                DoneToggle(segment: current, stored: day.mark(of: current)) { mark, setMark in
                    NowRunning(snapshot: snapshot, current: current, day: day, done: mark == .done) {
                        setMark(mark == .done ? nil : .done)
                    }
                }
            } else {
                NowIdle(next: snapshot.next.map { _ in NextUp(snapshot: snapshot, day: day) }, dayComplete: dayComplete)
            }
        }
        .glassCard()
    }
}
