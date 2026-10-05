import SyncdayCore
import SyncdayUI
import SwiftUI

/// Says which group an event belongs to, in the group's colour, and who added
/// it when that was somebody else. Personal events carry no badge.
struct SharedBadge: View {
    enum Size { case compact, full }

    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let groupId: Id?
    let authorId: Id?
    var size: Size = .compact
    /// Leaves out the group name, e.g. in a view showing only that group.
    var hideGroup = false

    var body: some View {
        if let groupId, let label = label(groupId) {
            HStack(spacing: Spacing.xs) {
                if mine {
                    GroupDot(groupId: groupId, size: size == .compact ? 7 : 10)
                } else {
                    PersonAvatar(userId: authorId, size: size == .compact ? 16 : 22)
                }
                Text(label)
                    .font(size == .compact ? .caption2.weight(.medium) : TextVariant.caption.font)
                    .foregroundStyle(theme.textTertiary)
                    .lineLimit(1)
            }
        }
    }

    private var mine: Bool { authorId == nil || authorId == directory.viewerId }

    private func label(_ groupId: Id) -> String? {
        let groupName = directory.group(groupId)?.group.name ?? String(localized: "Groups")
        if mine { return hideGroup ? nil : groupName }
        let author = directory.name(of: authorId)
        return hideGroup ? author : "\(author) · \(groupName)"
    }
}
