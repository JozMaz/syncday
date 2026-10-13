import SyncdayCore
import SyncdayUI
import SwiftUI

/// Starting a focus round on what is happening now, or pinning it to the Lock Screen.
struct NowActions: View {
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.lockScreenTimers) private var timers
    @Environment(\.scenePhase) private var scenePhase
    @State private var pinned = false
    @State private var blocked: SystemPermission?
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
                router.gated(.liveActivity, entitlements) { Task { await toggle() } }
            }
        }
        .permissionAlert($blocked)
        .task(id: segment.key) { pinned = timers.isShowing(.event) }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { pinned = timers.isShowing(.event) }
        }
    }

    /// Taking it off always works; putting it on needs Live Activities allowed.
    private func toggle() async {
        if !pinned, await !SystemPermission.liveActivities.isOn() {
            blocked = .liveActivities
            return
        }
        await pin()
    }

    private func pin() async {
        let timer = LockScreenTimer(
            title: title, label: String(localized: "NOW"), symbol: activity?.symbol ?? "clock.fill",
            color: activity?.color ?? .graphite, startsAt: instant(segment.startMinute), endsAt: instant(segment.endMinute)
        )
        await timers.show(.event, pinned ? nil : timer)
        pinned = timers.isShowing(.event)
    }

    private func instant(_ minute: Minutes) -> Date {
        toInstant(segment.date, minute, in: .current)
    }
}
