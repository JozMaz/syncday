import SyncdayData
import Observation
import WidgetKit

/// What iOS holds for the app outside its own storage follows the session:
/// once nobody is signed in, the notifications, Live Activities and widgets
/// lose what they showed of the account; a sign-in registers for pushes again.
enum DeviceSession {
    static func follow(_ session: Session, _ notifications: NotificationScheduler) async {
        for await viewerId in Observations({ session.viewerId }) {
            if viewerId == nil {
                await LiveTimers().endAll()
                await notifications.clear()
                WidgetCenter.shared.reloadAllTimelines()
            } else {
                await PushRegistration.registerIfAllowed()
            }
        }
    }
}
