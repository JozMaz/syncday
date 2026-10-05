import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct AccountTypeRow: View {
    @Environment(Session.self) private var session
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme

    private var type: AccountType { session.account?.accountType ?? .personal }

    private var title: LocalizedStringKey {
        switch type {
        case .personal: "Personal"
        case .family: "Family"
        case .business: "Business"
        case .group: "Group"
        }
    }

    var body: some View {
        Section {
            ActionRow("Account type") { router.present(.accountType) } trailing: {
                HStack(spacing: Spacing.sm) {
                    Image(systemName: type.profile.symbol)
                        .font(.system(size: 15, weight: .semibold))
                        .foregroundStyle(Color(theme.ramp(type.profile.color).base))
                    Text(title)
                }
            }
        }
        .themedRows()
    }
}
