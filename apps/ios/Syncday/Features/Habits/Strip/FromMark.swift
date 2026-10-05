import SyncdayCore
import SwiftUI

/// Credits a goal someone else set for you with their face on the ring's corner.
struct FromMark: View {
    @Environment(Directory.self) private var directory
    let habit: Habit

    var body: some View {
        if let author = habit.setBySomeoneElse(viewerId: directory.viewerId) {
            CornerMark { PersonAvatar(userId: author, size: 20) }
                .accessibilityLabel("from \(directory.name(of: author))")
        }
    }
}

extension Habit {
    /// Who set a shared goal, when it was not the viewer.
    func setBySomeoneElse(viewerId: Id?) -> Id? {
        guard groupId != nil, let authorId, authorId != viewerId else { return nil }
        return authorId
    }
}
