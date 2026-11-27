import SyncdayData
import UIKit

extension FeedbackContext {
    /// This build, this iPhone and the language the app speaks, sent with every message.
    @MainActor static var current: FeedbackContext {
        var system = utsname()
        uname(&system)
        let model = withUnsafeBytes(of: system.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
        return FeedbackContext(
            appVersion: AppVersion.display, osVersion: UIDevice.current.systemVersion, device: model,
            language: Bundle.main.preferredLocalizations.first ?? "en"
        )
    }
}
