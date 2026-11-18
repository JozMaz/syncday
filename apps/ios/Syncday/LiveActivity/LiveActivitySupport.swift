import UIKit

/// Live Activities exist only on iPhone. An iPad runs Syncday as an iPhone app
/// but has no Lock Screen timers and no switch for them in Settings, so nothing
/// about them is offered there.
enum LiveActivitySupport {
    static let isAvailable = !UIDevice.current.model.hasPrefix("iPad")
}
