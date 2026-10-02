#if DEBUG
import DayoCore
import DayoData
import Foundation

/// Demo mode runs the app signed in, on sample data, with no network and no
/// real account. Every setting comes from the launch environment (or the
/// `SIMCTL_CHILD_` variables of `simctl launch`); see apps/ios/DEMO.md.
enum DemoMode {
    static var isOn: Bool { value("DAYO_DEMO") == "1" }
    static var isPro: Bool { value("DAYO_FORCE_PRO") == "1" }
    static var themeMode: ThemeMode? { value("DAYO_DEMO_SCHEME").flatMap(ThemeMode.init(rawValue:)) }
    static var tab: AppTab? { value("DAYO_DEMO_TAB").flatMap(AppTab.init(rawValue:)) }
    static var sheet: String? { value("DAYO_DEMO_SHEET") }
    static var push: String? { value("DAYO_DEMO_PUSH") }
    static var group: SampleGroup? { value("DAYO_DEMO_GROUP").flatMap(SampleGroup.init(rawValue:)) }

    static let viewer = Account(
        id: newId(), email: "alex@example.com", firstName: "Alex", lastName: "Novák", color: .blue,
        emailVerified: value("DAYO_DEMO_UNVERIFIED") != "1", onboarded: DemoRoute.current != .profileSetup, plan: isPro ? .pro : .free,
        accountType: DemoRoute.current == nil ? .family : nil
    )

    static func value(_ key: String) -> String? {
        ProcessInfo.processInfo.environment[key] ?? UserDefaults.standard.string(forKey: key)
    }
}
#endif
