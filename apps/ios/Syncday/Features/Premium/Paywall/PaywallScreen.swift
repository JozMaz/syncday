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
                        ForEach(Array(benefits.enumerated()), id: \.element) { index, benefit in
                            BenefitRow(feature: benefit).appear(index: index + 2, stagger: 0.06)
                        }
                    }
                    if entitlements.isPro {
                        Text("You have Pro. Thank you!")
                            .textVariant(.headline)
                            .foregroundStyle(theme.accent)
                            .transition(.scale.combined(with: .opacity))
                    } else {
                        SharedProNote(accountType: session.account?.accountType)
                        PurchaseSection()
                    }
                }
                .padding(.horizontal, Spacing.gutter)
                .padding(.vertical, Spacing.lg)
            }
            .demoScroll()
            .themedBackground()
            .animation(.spring, value: entitlements.isPro)
            .sensoryFeedback(.success, trigger: entitlements.isPro) { wasPro, isPro in !wasPro && isPro }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
    }
}
