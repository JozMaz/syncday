extension PremiumFeature {
    /// The features the paywall gives a row of their own. The others ride along
    /// on one of these.
    public static let benefits: [PremiumFeature] = [
        .habits, .smartPlanning, .dayTemplates, .focus, .themes, .largeGroups, .advancedInsights,
    ]

    /// The paywall row that explains this feature.
    public var benefit: PremiumFeature {
        switch self {
        case .customAccent, .appIcons, .extraWidgets: .themes
        case .liveActivity: .focus
        default: self
        }
    }
}

extension AccountType {
    /// What this kind of account cares about most, pitched in that order.
    var benefitOrder: [PremiumFeature] {
        switch self {
        case .personal: [.smartPlanning, .dayTemplates, .habits, .focus, .themes, .advancedInsights, .largeGroups]
        case .family: [.largeGroups, .habits, .dayTemplates, .smartPlanning, .themes, .focus, .advancedInsights]
        case .business: [.largeGroups, .advancedInsights, .dayTemplates, .focus, .smartPlanning, .habits, .themes]
        case .group: [.largeGroups, .smartPlanning, .advancedInsights, .dayTemplates, .themes, .habits, .focus]
        }
    }
}

/// The benefit behind `feature` first, then the rest in the order that suits the account.
public func paywallBenefits(for type: AccountType?, leading feature: PremiumFeature?) -> [PremiumFeature] {
    let order = (type ?? .personal).benefitOrder
    let lead = feature?.benefit
    func rank(_ benefit: PremiumFeature) -> Int {
        benefit == lead ? -1 : order.firstIndex(of: benefit) ?? order.count
    }
    return PremiumFeature.benefits.sorted { rank($0) < rank($1) }
}
