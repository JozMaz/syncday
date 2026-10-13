import SyncdayCore
import SyncdayUI
import SwiftUI

/// "For Anna" on a group event meant for one person; "For you" when that is the viewer.
struct AssigneeTag: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let assigneeId: Id?

    var body: some View {
        if let assigneeId {
            HStack(spacing: Spacing.xs) {
                PersonAvatar(userId: assigneeId, size: 14)
                Group {
                    if assigneeId == directory.viewerId {
                        Text("For you")
                    } else {
                        Text("For \(directory.name(of: assigneeId))")
                    }
                }
                    .font(.caption2.weight(.medium))
                    .foregroundStyle(Color(theme.ramp(directory.colour(of: assigneeId)).text))
                    .lineLimit(1)
            }
        }
    }
}
