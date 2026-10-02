import DayoCore
import DayoUI
import SwiftUI

/// Starting a focus round on what is happening now, or pinning it to the Lock Screen.
struct NowActions: View {
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.lockScreenTimers) private var timers
    @State private var pinned = false
    let segment: DaySegment
    let activity: Activity?
    let title: String
    let ramp: Ramp

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Pill("Focus", symbol: "timer", ramp: ramp) {
                router.present(.focus(FocusSeed(
                    ruleId: segment.ruleId, activityId: segment.activityId, title: title, endsAt: instant(segment.endMinute)
                )))
            }
            Pill("On Lock Screen", symbol: "lock.iphone", ramp: ramp, active: pinned) {
                router.gated(.liveActivity, entitlements) { Task { await pin() } }
            }
        }
        .task(id: segment.key) { pinned = timers.isShowing(.event) }
    }

    private func pin() async {
        let timer = LockScreenTimer(
            title: title, label: String(localized: "NOW"), symbol: activity?.symbol ?? "clock.fill",
            color: activity?.color ?? .graphite, startsAt: instant(segment.startMinute), endsAt: instant(segment.endMinute)
        )
        await timers.show(.event, pinned ? nil : timer)
        pinned.toggle()
    }

    private func instant(_ minute: Minutes) -> Date {
        toInstant(segment.date, minute, in: .current)
    }
}
