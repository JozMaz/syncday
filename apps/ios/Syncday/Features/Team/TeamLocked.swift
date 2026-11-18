import SyncdayCore
import SyncdayUI
import SwiftUI

/// The group's owner is not on Pro: what this is and, for the owner, how to
/// get it. Anyone else buying Pro would not unlock it, so they are only told.
struct TeamLocked: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let isOwner: Bool

    var body: some View {
        Section {
            VStack(spacing: Spacing.lg) {
                Image(systemName: "person.3.sequence.fill")
                    .font(.system(size: 40))
                    .foregroundStyle(theme.accent)
                    .symbolMotion(.bounce)
                Text("Team availability comes with Pro for the group owner.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
                    .multilineTextAlignment(.center)
                if isOwner {
                    FilledButton("Upgrade to Pro") { router.present(.paywall(.largeGroups)) }
                }
            }
            .padding(.vertical, Spacing.lg)
        }
        .themedRows()
    }
}
