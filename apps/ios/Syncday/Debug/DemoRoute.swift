#if DEBUG
import SyncdayCore
import Foundation

/// `SYNCDAY_DEMO_ROUTE` starts demo mode short of the app proper, so the screens
/// before it can be seen: `auth` (signed out), `profileSetup`, `accountType`,
/// or a later onboarding step, `groupSetup:<type>`, `calendar:<type>` or `pro:<type>`.
enum DemoRoute: Equatable {
    case auth
    case profileSetup
    case onboarding(AccountTypeFlowModel.Step, AccountType)

    static var current: DemoRoute? {
        guard DemoMode.isOn, let raw = DemoMode.value("SYNCDAY_DEMO_ROUTE") else { return nil }
        let parts = raw.split(separator: ":", maxSplits: 1).map(String.init)
        let type = parts.count > 1 ? AccountType(rawValue: parts[1]) ?? .family : .family
        switch parts.first {
        case "auth": return .auth
        case "profileSetup": return .profileSetup
        case "accountType": return .onboarding(.type, type)
        case "groupSetup": return .onboarding(.group, type)
        case "calendar": return .onboarding(.calendar, type)
        case "notifications": return .onboarding(.notifications, type)
        case "pro": return .onboarding(.pro, type)
        default: return nil
        }
    }
}
#endif
