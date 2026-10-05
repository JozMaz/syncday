import SyncdayCore
import SwiftUI

/// How the paywall pitches one benefit row.
struct BenefitCopy {
    let symbol: String
    let color: ColorKey
    let title: LocalizedStringKey
    let body: LocalizedStringKey

    init(_ feature: PremiumFeature) {
        switch feature.benefit {
        case .habits:
            self.init("drop.fill", .sky, "Habits and water", "Daily goals like 2 L of water, with gentle reminders and streaks.")
        case .smartPlanning:
            self.init(
                "sparkles", .violet, "Smart day planning",
                "Fill free gaps, carry unfinished plans to tomorrow, morning and evening recaps."
            )
        case .focus:
            self.init("timer", .coral, "Focus sessions", "A Pomodoro timer on your Lock Screen and in the Dynamic Island.")
        case .largeGroups:
            self.init(
                "person.3.fill", .teal, "Bigger groups",
                "As many groups as you like, up to 25 people each. Everyone in them gets Pro group features."
            )
        case .advancedInsights:
            self.init(
                "chart.line.uptrend.xyaxis", .green, "Deeper insights", "Weekly reviews, completion rates and your streak history."
            )
        default:
            self.init("paintpalette.fill", .pink, "Themes and colours", "Any accent colour, extra themes, app icons and widgets.")
        }
    }

    private init(_ symbol: String, _ color: ColorKey, _ title: LocalizedStringKey, _ body: LocalizedStringKey) {
        self.symbol = symbol
        self.color = color
        self.title = title
        self.body = body
    }
}
