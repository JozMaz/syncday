import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct PaywallScreen: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    /// The gated feature that sent the person here; its benefit leads.
    let feature: PremiumFeature?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: Spacing.xxl) {
                    PaywallHero(accountType: session.account?.accountType).appear()
                    VStack(spacing: Spacing.lg) {
                        let benefits = paywallBenefits(for: session.account?.accountType, leading: feature)
                            .filter { LiveActivitySupport.isAvailable || $0.benefit != .focus }
                        ForEach(Array(benefits.enumerated()), id: \.element) { index, benefit in
                            BenefitRow(feature: benefit).appear(index: index + 2, stagger: 0.06)
                        }
                    }
                    switch entitlements.plan {
                    case .team:
                        thanks("You have Team. Thank you!")
                        FilledButton("Done") { dismiss() }
                    case .pro:
                        thanks("You have Pro. Thank you!")
                        FilledButton("Done") { dismiss() }
                        TeamUpgrade()
                    case .free:
                        SharedProNote(accountType: session.account?.accountType)
                        PurchaseSection(initial: initialTier)
                    }
                }
                .padding(.horizontal, Spacing.gutter)
                .padding(.vertical, Spacing.lg)
            }
            .demoScroll()
            .themedBackground()
            .animation(.spring, value: entitlements.plan)
            .sensoryFeedback(.success, trigger: entitlements.plan) { before, after in after.rank > before.rank }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
    }

    /// Teams and clubs outgrow a family-sized group first.
    private var initialTier: PlanOffer.Tier {
        switch session.account?.accountType {
        case .business, .group: .team
        default: .pro
        }
    }

    private func thanks(_ text: LocalizedStringKey) -> some View {
        Text(text)
            .textVariant(.headline)
            .foregroundStyle(theme.accent)
            .transition(.scale.combined(with: .opacity))
    }
}
