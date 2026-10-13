import SyncdayCore
import SyncdayData
import SwiftUI

/// Focus rounds on whatever the person opened it from, or on nothing in
/// particular. The session keeps running when the sheet closes or the app quits;
/// on Pro it also runs on the Lock Screen and in the Dynamic Island.
struct FocusScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.focusLiveActivity) private var liveActivity
    @Environment(\.focusReminders) private var reminders
    let seed: FocusSeed?

    var body: some View {
        FocusSheet(
            seed: seed,
            controller: FocusController(
                store: RunningFocusStore(UserDefaultsStore(suiteName: AppEnvironment.appGroup)),
                sessions: FocusSessionRepository(environment.database),
                liveActivity: entitlements.can(.liveActivity) ? liveActivity : NoFocusLiveActivity(),
                reminders: reminders
            )
        )
    }
}
