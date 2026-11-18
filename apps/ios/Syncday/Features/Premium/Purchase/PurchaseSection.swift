import SyncdayUI
import SwiftUI

/// Everything under the benefits on the free plan: the plans once the store
/// has answered, or why there are none.
struct PurchaseSection: View {
    private enum Phase {
        case loading
        case loaded([PlanOffer], eligible: Set<String>)
        case unavailable(String?)

        var isLoading: Bool {
            if case .loading = self { true } else { false }
        }
    }

    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    @State private var phase = Phase.loading
    @State private var actions = PurchaseActions()
    @State private var tier: PlanOffer.Tier
    /// The tiers on offer here: both, or only Team for someone who has Pro.
    let tiers: [PlanOffer.Tier]

    init(tiers: [PlanOffer.Tier] = [.pro, .team], initial: PlanOffer.Tier = .pro) {
        self.tiers = tiers
        _tier = State(initialValue: tiers.contains(initial) ? initial : tiers[0])
    }

    var body: some View {
        Group {
            if !entitlements.store.isEnabled && demoOffers == nil {
                FilledButton("Coming soon") {}.disabled(true)
            } else {
                switch phase {
                case .loading:
                    ProgressView().frame(maxWidth: .infinity, minHeight: 120)
                case .loaded(let offers, let eligible):
                    let shown = offers.filter { tiers.contains($0.tier) }
                    let available = tiers.filter { tier in shown.contains { $0.tier == tier } }
                    VStack(spacing: Spacing.lg) {
                        if available.count > 1 { TierPicker(tier: $tier) }
                        let current = shown.filter { $0.tier == (available.contains(tier) ? tier : available.first) }
                        if !current.isEmpty {
                            PlanChooser(offers: current, eligible: eligible, actions: actions).id(current.first?.tier)
                        }
                        PurchaseLinks(actions: actions)
                    }
                    .transition(.opacity)
                    .id("end")
                case .unavailable(let message):
                    VStack(spacing: Spacing.md) {
                        Text(message ?? String(localized: "Plans are unavailable right now. Try again later."))
                            .textVariant(.caption)
                            .foregroundStyle(theme.textSecondary)
                            .multilineTextAlignment(.center)
                        TextLink("Try again") {
                            phase = .loading
                            Task { await load() }
                        }
                    }
                }
            }
        }
        .animation(.default, value: phase.isLoading)
        .purchaseNoticeAlert(actions)
        .task { await load() }
    }

    private var demoOffers: [PlanOffer]? {
        #if DEBUG
        DemoPlans.offers
        #else
        nil
        #endif
    }

    private func load() async {
        #if DEBUG
        if let demoOffers {
            phase = .loaded(demoOffers, eligible: DemoPlans.eligible)
            return
        }
        #endif
        guard entitlements.store.isEnabled else { return }
        do {
            let offers = try await entitlements.store.offers()
            guard !offers.isEmpty else {
                phase = .unavailable(nil)
                return
            }
            phase = .loaded(offers, eligible: await entitlements.store.trialEligibility(offers))
        } catch {
            phase = .unavailable(error.localizedDescription)
        }
    }
}

