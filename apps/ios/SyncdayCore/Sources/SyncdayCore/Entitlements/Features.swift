public enum PremiumFeature: String, CaseIterable, Codable, Hashable, Sendable {
    case customAccent, themes, habits, smartPlanning, focus, liveActivity, appIcons, extraWidgets
    case advancedInsights, largeGroups, dayTemplates
}

public func isPro(_ plan: Plan) -> Bool {
    plan != .free
}

public func isFeatureAllowed(_ plan: Plan, _ feature: PremiumFeature) -> Bool {
    isPro(plan)
}
