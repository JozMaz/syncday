import SyncdayCore
import SyncdayUI
import SwiftUI

/// The whole row opens the editor, not only the icon and the name.
struct ActivityListRow: View {
    @Environment(\.theme) private var theme
    let activity: Activity
    let open: () -> Void

    var body: some View {
        Button(action: open) {
            HStack(spacing: Spacing.md) {
                SymbolTile(activity.symbol, ramp: theme.ramp(activity.color))
                    .opacity(activity.isArchived ? 0.5 : 1)
                Text(activity.name)
                    .font(.system(size: 15, weight: .medium))
                    .foregroundStyle(activity.isArchived ? theme.textSecondary : theme.text)
                    .lineLimit(1)
                Spacer(minLength: Spacing.sm)
                if activity.isArchived {
                    Image(systemName: "eye.slash")
                        .font(.footnote)
                        .foregroundStyle(theme.textTertiary)
                        .accessibilityLabel("Hidden from the picker")
                }
                Image(systemName: "chevron.right")
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(theme.textTertiary)
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .listRowInsets(EdgeInsets(top: 6, leading: Spacing.lg, bottom: 6, trailing: Spacing.lg))
        .listRowBackground(theme.surface)
    }
}
