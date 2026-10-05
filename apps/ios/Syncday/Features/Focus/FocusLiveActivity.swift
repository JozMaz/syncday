import SyncdayCore
import SwiftUI

/// Mirrors the running focus session on the Lock Screen and in the Dynamic
/// Island. `start` comes when a session begins, `update` on every pause,
/// resume, skip and step change (also the first change after a relaunch, when
/// the activity may already be showing), and `end` when it stops or finishes.
protocol FocusLiveActivity: Sendable {
    func start(_ timer: FocusTimer) async
    func update(_ timer: FocusTimer) async
    func end() async
}

/// Until the widget extension provides one, the timer stays in the app.
struct NoFocusLiveActivity: FocusLiveActivity {
    func start(_ timer: FocusTimer) async {}
    func update(_ timer: FocusTimer) async {}
    func end() async {}
}

extension EnvironmentValues {
    @Entry var focusLiveActivity: any FocusLiveActivity = NoFocusLiveActivity()
}
