import SyncdayUI
import SwiftUI

/// Pro or Team, and in a line what the difference is: how big a group can grow.
struct TierPicker: View {
    @Environment(\.theme) private var theme
    @Binding var tier: PlanOffer.Tier

    var body: some View {
        VStack(spacing: Spacing.sm) {
            Picker("Plan", selection: $tier.animation(.snappy)) {
                Text("Pro").tag(PlanOffer.Tier.pro)
                Text(String(localized: "plan.team", defaultValue: "Team", comment: "The Team plan's name, kept like Pro")).tag(PlanOffer.Tier.team)
            }
            .pickerStyle(.segmented)
            .sensoryFeedback(.selection, trigger: tier)
            Text(tier == .pro ? LocalizedStringKey("Every Pro feature, with groups of up to 8 people. Made for families.") : "Every Pro feature, with groups of up to 50 people. Made for teams and clubs.")
                .textVariant(.caption)
                .foregroundStyle(theme.textSecondary)
                .multilineTextAlignment(.center)
                .contentTransition(.opacity)
        }
    }
}
