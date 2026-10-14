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
            self.init(
                "drop.fill", .sky, "Unlimited habits",
                "Three goals such as water and steps are free. Pro adds as many as you like, each with its reminders."
            )
        case .smartPlanning:
            self.init(
                "sparkles", .violet, "Smart day planning",
                "Suggestions for free time, unfinished plans carried over, and morning and evening recaps."
            )
        case .focus:
            self.init(
                "lock.iphone", .coral, "Timers on your Lock Screen",
                "Your focus timer and what's on now, on the Lock Screen and in the Dynamic Island."
            )
        case .largeGroups:
            self.init(
                "person.3.fill", .teal, "Bigger groups",
                "As many groups as you like, up to 8 people each, or 50 with Team. Everyone in them gets Pro group features."
            )
        case .dayTemplates:
            self.init(
                "square.on.square", .indigo, "Day templates",
                "Save a day that works, like a workday or a weekend with the kids, and lay it onto any other day in one tap."
            )
        case .advancedInsights:
            self.init(
                "chart.line.uptrend.xyaxis", .green, "Deeper insights", "Weekly reviews, completion rates and your streak history."
            )
        default:
            self.init("paintpalette.fill", .pink, "Themes and colours", "Any accent colour, extra themes, and an app icon in your colours.")
        }
    }

    private init(_ symbol: String, _ color: ColorKey, _ title: LocalizedStringKey, _ body: LocalizedStringKey) {
        self.symbol = symbol
        self.color = color
        self.title = title
        self.body = body
    }
}
