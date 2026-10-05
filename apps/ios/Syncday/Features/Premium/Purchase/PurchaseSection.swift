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

    var body: some View {
        Group {
            if !entitlements.store.isEnabled && demoOffers == nil {
                FilledButton("Coming soon") {}.disabled(true)
            } else {
                switch phase {
                case .loading:
                    ProgressView().frame(maxWidth: .infinity, minHeight: 120)
                case .loaded(let offers, let eligible):
                    VStack(spacing: Spacing.lg) {
                        PlanChooser(offers: offers, eligible: eligible, actions: actions)
                        PurchaseLinks(actions: actions)
                    }
                    .transition(.opacity)
                    .id("end")
                case .unavailable(let message):
                    Text(message ?? String(localized: "Plans are unavailable right now. Try again later."))
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                        .multilineTextAlignment(.center)
                }
            }
        }
        .animation(.default, value: phase.isLoading)
        .purchaseFailureAlert(actions)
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

