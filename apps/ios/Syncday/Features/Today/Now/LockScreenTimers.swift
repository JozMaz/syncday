import SyncdayCore
import Foundation
import SwiftUI

/// Which Lock Screen timer something occupies; there is one of each at a time.
enum LockScreenTimerKind: String, Sendable {
    case event, focus
}

/// What a Lock Screen timer shows.
struct LockScreenTimer: Hashable, Sendable {
    var title: String
    var label: String
    var symbol: String
    var color: ColorKey
    var startsAt: Date
    var endsAt: Date
}

/// Pins a running timer to the Lock Screen as a Live Activity.
protocol LockScreenTimers: Sendable {
    func isShowing(_ kind: LockScreenTimerKind) -> Bool
    /// Nil takes that kind's timer down.
    func show(_ kind: LockScreenTimerKind, _ timer: LockScreenTimer?) async
}

/// Shows nothing; the default until the app injects `LiveTimers`, and in previews.
struct PlaceholderLockScreenTimers: LockScreenTimers {
    func isShowing(_ kind: LockScreenTimerKind) -> Bool { false }
    func show(_ kind: LockScreenTimerKind, _ timer: LockScreenTimer?) async {}
}

extension EnvironmentValues {
    @Entry var lockScreenTimers: any LockScreenTimers = PlaceholderLockScreenTimers()
}
