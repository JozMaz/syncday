import SyncdayCore

extension Entitlements {
    /// The free trial this person can still take, the longest on offer, or nil
    /// when there is none or the store cannot say.
    func availableTrial() async -> TrialLength? {
        #if DEBUG
        if let offers = DemoPlans.offers { return longestTrial(offers, eligible: DemoPlans.eligible) }
        #endif
        guard !isPro, store.isEnabled, let offers = try? await store.offers(), !offers.isEmpty else { return nil }
        return longestTrial(offers, eligible: await store.trialEligibility(offers))
    }

    private func longestTrial(_ offers: [PlanOffer], eligible: Set<String>) -> TrialLength? {
        offers.filter { eligible.contains($0.productId) }.compactMap(\.freeTrial).max { $0.days < $1.days }?.trialLength
    }
}
