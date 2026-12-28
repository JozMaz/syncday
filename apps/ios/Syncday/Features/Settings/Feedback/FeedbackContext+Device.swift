import SyncdayData
import UIKit

extension FeedbackContext {
    /// This build, this iPhone and the language the app speaks, sent with every message.
    @MainActor static var current: FeedbackContext {
        FeedbackContext(
            appVersion: AppVersion.display, osVersion: UIDevice.current.systemVersion, device: ClientDescription.deviceModel,
            language: Bundle.main.preferredLocalizations.first ?? "en"
        )
    }
}
