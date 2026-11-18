import SyncdayCore
import SyncdayUI
import SwiftUI

/// Starting a focus round on what is happening now, or pinning it to the Lock Screen.
struct NowActions: View {
    @Environment(Router.self) private var router
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.lockScreenTimers) private var timers
    @AppStorage(PinnedEvent.key) private var pinnedId = ""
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
            if LiveActivitySupport.isAvailable {
                Pill("On Lock Screen", symbol: "lock.iphone", ramp: ramp, active: pinned) {
                    router.gated(.liveActivity, entitlements) { Task { await toggle() } }
                }
            }
        }
        .permissionAlert($blocked)
    }

    /// Only this event's timer lights the pill; one pinned for an earlier event does not.
    private var pinned: Bool { pinnedId == PinnedEvent.id(segment) }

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
        pinnedId = !pinned && timers.isShowing(.event) ? PinnedEvent.id(segment) : ""
    }

    private func instant(_ minute: Minutes) -> Date {
        toInstant(segment.date, minute, in: .current)
    }
}
