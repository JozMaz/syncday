import SyncdayUI
import SwiftUI

/// For someone on Pro whose group has outgrown eight people.
struct TeamUpgrade: View {
    @Environment(\.theme) private var theme

    var body: some View {
        VStack(spacing: Spacing.lg) {
            VStack(spacing: Spacing.xs) {
                Text("Need bigger groups?").textVariant(.headline).foregroundStyle(theme.text)
                Text("Team keeps everything in Pro and lets each of your groups grow to 50 people. You only pay the difference for the time left.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
            }
            PurchaseSection(tiers: [.team])
        }
        .padding(Spacing.lg)
        .background(theme.surface, in: .rect(cornerRadius: Radius.xl))
    }
}
