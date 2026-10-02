import DayoCore
import DayoUI
import SwiftUI

/// Where a shared activity lives and who added it; the footer says whether the
/// viewer may change it, since the form turns read-only when they may not.
struct ActivityGroupSection: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let groupId: Id
    let authorId: Id?

    var body: some View {
        Section {
            SharedBadge(groupId: groupId, authorId: authorId, size: .full)
        } footer: {
            Text(describeAccess(directory.group(groupId)?.access).summary)
        }
        .listRowBackground(theme.surface)
    }
}
