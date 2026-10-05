import SyncdayCore
import Foundation
import Observation

/// Everything that opens as a sheet over the tabs, the way the old app's modal
/// routes did. Screens ask the router instead of presenting sheets themselves,
/// so a deep link and a tap land on the same place.
enum Sheet: Identifiable, Hashable {
    case newEvent(NewEventSeed)
    case event(ruleId: Id, date: LocalDate)
    case editEvent(ruleId: Id, date: LocalDate)
    case newActivity
    case activity(Id)
    case newHabit(groupId: Id?)
    case habit(Id)
    case paywall(PremiumFeature?)
    case fillGap(FillGapSeed)
    case focus(FocusSeed?)
    case team(Id)
    case accountType
    case invite(token: String)
    case resetPassword(token: String)
    case verifyEmail(token: String)

    var id: Self { self }
}

struct NewEventSeed: Hashable {
    var date: LocalDate
    var startMinute: Minutes?
    var groupId: Id?
}

struct FillGapSeed: Hashable {
    var date: LocalDate
    var startMinute: Minutes
    var endMinute: Minutes
    var groupId: Id?
}

/// A focus round started from an event: what is on now, or one opened from its
/// detail, which has no end to run up to.
struct FocusSeed: Hashable {
    var ruleId: Id
    var activityId: Id?
    var title: String
    var endsAt: Date?
}

@Observable
final class Router {
    var sheet: Sheet?
    var tab = AppTab.launch
    /// A group a notification asked to open; the Settings tab pushes it.
    var openGroup: Id?

    func present(_ sheet: Sheet) {
        self.sheet = sheet
    }

    /// Paid features either open or explain themselves on the paywall.
    func gated(_ feature: PremiumFeature, _ entitlements: Entitlements, open: () -> Void) {
        if entitlements.can(feature) { open() } else { present(.paywall(feature)) }
    }

    /// Lands where a tapped notification points.
    func open(_ route: PushRoute, today: LocalDate) {
        sheet = nil
        switch route {
        case .settings: tab = .settings
        case .today: tab = .today
        case .event(let ruleId):
            tab = .today
            present(.event(ruleId: ruleId, date: today))
        case .group(let id):
            tab = .settings
            openGroup = id
        }
    }

    func handle(_ url: URL) {
        let parts = url.pathComponents.filter { $0 != "/" }
        let route = url.host() == nil || url.host() == "syncday.app" ? parts : [url.host() ?? ""] + parts
        guard route.count == 2 else { return }
        switch route[0] {
        case "invite": present(.invite(token: route[1]))
        case "reset": present(.resetPassword(token: route[1]))
        case "verify": present(.verifyEmail(token: route[1]))
        default: break
        }
    }
}
