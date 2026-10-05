import SyncdayCore
import SyncdayData
import SwiftUI

/// Focus rounds on whatever the person opened it from, or on nothing in
/// particular. The session keeps running when the sheet closes or the app quits.
struct FocusScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.focusLiveActivity) private var liveActivity
    @Environment(\.focusReminders) private var reminders
    let seed: FocusSeed?

    var body: some View {
        FocusSheet(
            seed: seed,
            controller: FocusController(
                store: RunningFocusStore(UserDefaultsStore(suiteName: AppEnvironment.appGroup)),
                sessions: FocusSessionRepository(environment.database),
                liveActivity: liveActivity,
                reminders: reminders
            )
        )
    }
}
