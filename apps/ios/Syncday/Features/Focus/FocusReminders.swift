import SyncdayCore
import SwiftUI

/// Told whenever the running focus session changes, so the step-change
/// notifications (`planFocusNotifications`) can be planned again.
protocol FocusReminders: Sendable {
    func reschedule(for focus: RunningFocus?) async
}

struct NoFocusReminders: FocusReminders {
    func reschedule(for focus: RunningFocus?) async {}
}

extension EnvironmentValues {
    @Entry var focusReminders: any FocusReminders = NoFocusReminders()
}
