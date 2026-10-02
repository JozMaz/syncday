import DayoCore
import DayoUI
import SwiftUI

struct PaywallHero: View {
    @Environment(\.theme) private var theme
    let accountType: AccountType?

    private var title: LocalizedStringKey {
        switch accountType ?? .personal {
        case .personal: "Dayo Pro"
        case .family: "Family Pro"
        case .business: "Team Pro"
        case .group: "Group Pro"
        }
    }

    var body: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: "crown.fill")
                .font(.system(size: 38))
                .foregroundStyle(theme.onAccent)
                .symbolEffect(.bounce, options: .nonRepeating)
                .frame(width: 84, height: 84)
                .background(theme.accent, in: .circle)
                .glow(theme.accent, opacity: 0.45, radius: 18, y: 8)
                .padding(.bottom, Spacing.sm)
            Text(title).textVariant(.display).foregroundStyle(theme.text)
            Text("Everything you need to own your day, not just plan it.")
                .textVariant(.body)
                .foregroundStyle(theme.textSecondary)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
    }
}
