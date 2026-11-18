import SyncdayCore
import SwiftUI

/// How each account type introduces itself during onboarding.
struct AccountTypeCopy {
    struct Feature: Identifiable {
        let symbol: String
        let text: LocalizedStringKey
        let isPro: Bool

        var id: String { symbol }
    }

    let title: LocalizedStringResource
    let tagline: LocalizedStringKey
    let features: [Feature]
    let proTitle: LocalizedStringKey
    /// Shared types only: the step that names their first group.
    let groupTitle: LocalizedStringKey
    let groupPlaceholder: LocalizedStringKey?
}

extension AccountType {
    var copy: AccountTypeCopy {
        switch self {
        case .personal:
            AccountTypeCopy(
                title: "Personal", tagline: "Plan your own days, one block at a time.",
                features: [
                    .init(symbol: "sparkles", text: "Smart planning that fills your free time", isPro: true),
                    .init(symbol: "drop.fill", text: "Habits and daily goals with streaks", isPro: false),
                    LiveActivitySupport.isAvailable
                        ? .init(symbol: "timer", text: "A focus timer on your Lock Screen", isPro: true)
                        : .init(symbol: "timer", text: "A focus timer with breaks", isPro: false),
                ],
                proTitle: "Get more out of every day", groupTitle: "Name your group", groupPlaceholder: nil
            )
        case .family:
            AccountTypeCopy(
                title: "Family", tagline: "One shared calendar for the whole household.",
                features: [
                    .init(symbol: "calendar", text: "A shared family calendar", isPro: false),
                    .init(symbol: "drop.fill", text: "Shared goals with reminders on every phone", isPro: true),
                    .init(symbol: "person.crop.circle.badge.checkmark", text: "See who's doing what today", isPro: false),
                ],
                proTitle: "Made for families", groupTitle: "Name your family", groupPlaceholder: "e.g. The Miller family"
            )
        case .business:
            AccountTypeCopy(
                title: "Business", tagline: "Shifts, meetings and who's free when.",
                features: [
                    .init(symbol: "person.badge.clock.fill", text: "Shifts and meetings assigned to people", isPro: false),
                    .init(symbol: "calendar.badge.clock", text: "Team availability and a time that suits everyone", isPro: true),
                    .init(symbol: "chart.bar.fill", text: "Team progress at a glance", isPro: true),
                ],
                proTitle: "Made for teams", groupTitle: "Name your business", groupPlaceholder: "e.g. Brightline Studio"
            )
        case .group:
            AccountTypeCopy(
                title: "Group", tagline: "Clubs, classes and teams that meet regularly.",
                features: [
                    .init(symbol: "person.3.fill", text: "Regular sessions and events for every member", isPro: false),
                    .init(symbol: "hand.raised.fill", text: "See who's coming to each event", isPro: true),
                    .init(symbol: "megaphone.fill", text: "Announcements to every member", isPro: true),
                ],
                proTitle: "Made for clubs and groups", groupTitle: "Name your group",
                groupPlaceholder: "e.g. Riverside Tennis Club"
            )
        }
    }
}
