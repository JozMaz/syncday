import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The plans on offer, the button that buys the chosen one, and its terms.
struct PlanChooser: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var selection: PlanOffer.ID?
    let offers: [PlanOffer]
    let eligible: Set<String>
    let actions: PurchaseActions

    private var chosen: PlanOffer {
        offers.first { $0.id == selection } ?? offers[0]
    }

    private func trial(_ offer: PlanOffer) -> TrialLength? {
        eligible.contains(offer.productId) ? offer.freeTrial?.trialLength : nil
    }

    var body: some View {
        let saving = offers.yearlySavingPercent
        let trial = trial(chosen)
        VStack(spacing: Spacing.md) {
            ForEach(offers) { offer in
                PlanOption(
                    offer: offer, isSelected: offer.id == chosen.id, saving: offer.kind == .annual ? saving : nil,
                    fullPrice: offer.kind == .annual ? offers.twelveMonthsString : nil, trial: self.trial(offer)
                ) {
                    withAnimation(.snappy) { selection = offer.id }
                }
            }
            FilledButton(trial.map { "Start \($0.length) free trial" } ?? "Continue", isBusy: actions.isBusy) {
                Task {
                    if await actions.buy(chosen, store: entitlements.store, session: session) { dismiss() }
                }
            }
            .padding(.top, Spacing.xs)
            if let trial {
                Text("Free for \(trial.span), then \(chosen.priceAfterTrial). Cancel at least a day before the trial ends and you will not be charged.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
            }
        }
    }
}
