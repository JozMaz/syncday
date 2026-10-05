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
    let groupPlaceholder: LocalizedStringKey?

    /// The title as it reads mid-sentence, e.g. "Name your family".
    var noun: String { String(localized: title).lowercased() }
}

extension AccountType {
    var copy: AccountTypeCopy {
        switch self {
        case .personal:
            AccountTypeCopy(
                title: "Personal", tagline: "Plan your own day, one block at a time.",
                features: [
                    .init(symbol: "sparkles", text: "Smart day planning that fills free time", isPro: false),
                    .init(symbol: "drop.fill", text: "Water and habits with streaks", isPro: true),
                    .init(symbol: "timer", text: "Focus timer on your Lock Screen", isPro: true),
                ],
                groupPlaceholder: nil
            )
        case .family:
            AccountTypeCopy(
                title: "Family", tagline: "One shared day for the whole household.",
                features: [
                    .init(symbol: "calendar", text: "A shared family calendar", isPro: false),
                    .init(symbol: "drop.fill", text: "Set goals like water, reminders go to each phone", isPro: true),
                    .init(symbol: "person.crop.circle.badge.checkmark", text: "See who is doing what today", isPro: false),
                ],
                groupPlaceholder: "e.g. The Novaks"
            )
        case .business:
            AccountTypeCopy(
                title: "Business", tagline: "Shifts, meetings and who is free when.",
                features: [
                    .init(symbol: "person.badge.clock.fill", text: "Shifts and meetings assigned to people", isPro: false),
                    .init(symbol: "calendar.badge.clock", text: "Team availability and finding a common time", isPro: true),
                    .init(symbol: "chart.bar.fill", text: "Team progress overview", isPro: true),
                ],
                groupPlaceholder: "e.g. ACME Ltd"
            )
        case .group:
            AccountTypeCopy(
                title: "Group", tagline: "Clubs, classes and teams that meet regularly.",
                features: [
                    .init(symbol: "figure.run", text: "Practices and events for everyone", isPro: false),
                    .init(symbol: "hand.raised.fill", text: "Going or not: see who is coming", isPro: true),
                    .init(symbol: "megaphone.fill", text: "Announcements to every member", isPro: true),
                ],
                groupPlaceholder: "e.g. Tuesday football"
            )
        }
    }
}
