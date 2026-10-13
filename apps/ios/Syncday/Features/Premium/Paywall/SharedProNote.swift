import SyncdayCore
import SyncdayUI
import SwiftUI

/// For the accounts built around others: one subscription covers the group,
/// which is the best reason to buy it and easy to miss.
struct SharedProNote: View {
    @Environment(\.theme) private var theme
    let accountType: AccountType?

    private var title: LocalizedStringKey? {
        switch accountType {
        case .family: "One subscription for the whole family"
        case .business: "One subscription for the whole team"
        case .group: "One subscription for the whole group"
        case .personal, nil: nil
        }
    }

    var body: some View {
        if let title {
            HStack(alignment: .top, spacing: Spacing.md) {
                Image(systemName: "person.3.fill")
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(theme.accent)
                    .frame(width: 28)
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text(title).textVariant(.headline).foregroundStyle(theme.text)
                    Text(accountType == .family
                        ? LocalizedStringKey("Only you subscribe. Everyone in your groups gets the Pro group features, and through Family Sharing up to five family members get all of Pro too.")
                        : "Only you subscribe. Everyone in the groups you own gets the Pro group features, at no cost to them.")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
            .padding(Spacing.lg)
            .background(theme.accentSoft, in: .rect(cornerRadius: Radius.lg))
            .overlay(RoundedRectangle(cornerRadius: Radius.lg).strokeBorder(theme.accentBorder))
        }
    }
}
