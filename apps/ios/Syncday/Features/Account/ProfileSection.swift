import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The way into the profile page, showing enough of it to be worth tapping.
struct ProfileSection: View {
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme

    var body: some View {
        if let account = session.account {
            Section("Profile") {
                NavigationLink {
                    ProfileScreen()
                } label: {
                    HStack(spacing: Spacing.md) {
                        AccountAvatar(account: account, size: 48)
                        VStack(alignment: .leading, spacing: Spacing.xs) {
                            Text(displayName(account.profile)).textVariant(.headline).foregroundStyle(theme.text)
                            Text(account.email ?? "—").textVariant(.caption).foregroundStyle(theme.textSecondary)
                        }
                        .lineLimit(1)
                    }
                    .padding(.vertical, Spacing.xs)
                }
            }
            .themedRows()
        }
    }
}
