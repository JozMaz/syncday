import SyncdayCore
import SwiftUI

/// The kinds of group someone can start: every account type but personal.
enum GroupKind: String, CaseIterable, Hashable {
    case family, business, group

    /// A tile can ask for a kind; otherwise it follows how the app is used.
    init(_ type: AccountType?) {
        self = type.flatMap { GroupKind(rawValue: $0.rawValue) } ?? .family
    }

    var accountType: AccountType { AccountType(rawValue: rawValue)! }
    var profile: AccountProfile { accountType.profile }
    var title: LocalizedStringResource { accountType.copy.title }
    var namePlaceholder: LocalizedStringKey { accountType.copy.groupPlaceholder ?? "Family, Team, Flatmates…" }
    var defaultPolicy: EventPolicy { accountType.defaultEventPolicy }

    var hint: LocalizedStringKey {
        switch self {
        case .family: "Home, kids and chores"
        case .business: "Shifts and meetings"
        case .group: "Practice and events"
        }
    }

    /// Clubs usually meet on a fixed rhythm, so they start with practice in place.
    var startsWithPractice: Bool { self == .group }
}
