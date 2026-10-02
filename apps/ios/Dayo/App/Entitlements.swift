import DayoCore
import DayoData
import Foundation
import Observation

/// Pro if either the store or the account says so. The store answers the
/// moment a purchase lands; the account follows once the webhook has run.
@Observable
final class Entitlements {
    var storePlan: Plan?
    private let session: Session

    init(session: Session) {
        self.session = session
    }

    var plan: Plan {
        #if DEBUG
        if ProcessInfo.processInfo.environment["DAYO_FORCE_PRO"] == "1" { return .pro }
        #endif
        if storePlan == .pro || session.account?.plan == .pro { return .pro }
        return session.account?.plan ?? storePlan ?? .free
    }

    var isPro: Bool { plan == .pro }

    func can(_ feature: PremiumFeature) -> Bool {
        isFeatureAllowed(plan, feature)
    }
}
