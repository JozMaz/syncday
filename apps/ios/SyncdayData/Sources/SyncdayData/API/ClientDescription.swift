import Foundation

/// The phone and build behind every request, e.g. "iPhone14,5", iOS 26.2 and
/// 1.0.4 (17), so the admin can tell which phones and versions are in use.
public struct ClientDescription: Sendable, Equatable {
    public let headers: [String: String]

    public static let current = ClientDescription(bundle: .main, model: deviceModel)

    public init(bundle: Bundle, model: String) {
        let info = bundle.infoDictionary
        var headers = ["X-Syncday-Platform": "ios", "X-Syncday-Model": model, "X-Syncday-OS": Self.systemVersion]
        headers["X-Syncday-App"] = info?["CFBundleShortVersionString"] as? String
        headers["X-Syncday-Build"] = info?["CFBundleVersion"] as? String
        self.headers = headers
    }

    private static var systemVersion: String {
        let version = ProcessInfo.processInfo.operatingSystemVersion
        let base = "\(version.majorVersion).\(version.minorVersion)"
        return version.patchVersion > 0 ? "\(base).\(version.patchVersion)" : base
    }

    /// The model's own code, as Apple names it: "iPhone14,5" is an iPhone 13.
    public static let deviceModel: String = {
        if let simulated = ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"] {
            return "Simulator \(simulated)"
        }
        var system = utsname()
        uname(&system)
        return withUnsafeBytes(of: system.machine) { String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self) }
    }()
}
