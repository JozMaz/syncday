#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation

/// Demo mode runs the app signed in, on sample data, with no network and no
/// real account. Every setting comes from the launch environment (or the
/// `SIMCTL_CHILD_` variables of `simctl launch`); see apps/ios/DEMO.md.
enum DemoMode {
    static var isOn: Bool { value("SYNCDAY_DEMO") == "1" }
    static var isPro: Bool { value("SYNCDAY_FORCE_PRO") == "1" }
    static var themeMode: ThemeMode? { value("SYNCDAY_DEMO_SCHEME").flatMap(ThemeMode.init(rawValue:)) }
    static var themeId: ThemeId? { value("SYNCDAY_DEMO_THEME").flatMap(ThemeId.init(rawValue:)) }
    static var accent: ColorKey? { value("SYNCDAY_DEMO_ACCENT").flatMap(ColorKey.init(rawValue:)) }
    static var tab: AppTab? { value("SYNCDAY_DEMO_TAB").flatMap(AppTab.init(rawValue:)) }
    static var sheet: String? { value("SYNCDAY_DEMO_SHEET") }
    static var push: String? { value("SYNCDAY_DEMO_PUSH") }
    static var group: SampleGroup? { value("SYNCDAY_DEMO_GROUP").flatMap(SampleGroup.init(rawValue:)) }
    /// The Home Screen icon as `<background>-<blocks>`, e.g. `pink-match`.
    static var icon: AppIconChoice? { value("SYNCDAY_DEMO_ICON").map { AppIconChoice(iconName: "AppIcon-\($0)") } }

    private static let viewerName = samplePerson("Alex", "Morgan")

    static let viewer = Account(
        id: newId(), email: "alex@example.com", firstName: viewerName.first, lastName: viewerName.last, color: .blue,
        emailVerified: value("SYNCDAY_DEMO_UNVERIFIED") != "1", onboarded: DemoRoute.current != .profileSetup, plan: isPro ? .pro : .free,
        accountType: DemoRoute.current == nil ? .family : nil
    )

    static func value(_ key: String) -> String? {
        ProcessInfo.processInfo.environment[key] ?? UserDefaults.standard.string(forKey: key)
    }
}
#endif
