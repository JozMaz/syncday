import Foundation

enum StoreConfiguration {
    /// `REVENUECAT_IOS_KEY` from the build settings, passed through Info.plist.
    /// An empty or unexpanded value leaves purchases switched off.
    static var apiKey: String? {
        guard let key = Bundle.main.object(forInfoDictionaryKey: "RevenueCatAPIKey") as? String,
              !key.isEmpty, !key.hasPrefix("$(") else { return nil }
        return key
    }
}
