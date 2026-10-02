import DayoCore
import DayoUI
import SwiftUI

/// The group's owner is not on Pro: what this is and how to get it.
struct TeamLocked: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme

    var body: some View {
        Section {
            VStack(spacing: Spacing.lg) {
                Image(systemName: "person.3.sequence.fill")
                    .font(.system(size: 40))
                    .foregroundStyle(theme.accent)
                    .symbolEffect(.bounce, options: .nonRepeating)
                Text("Team availability comes with Pro for the group owner.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
                FilledButton("Upgrade to Pro") { router.present(.paywall(.largeGroups)) }
            }
            .padding(.vertical, Spacing.lg)
        }
        .themedRows()
    }
}
