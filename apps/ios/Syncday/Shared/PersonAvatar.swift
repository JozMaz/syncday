import SyncdayCore
import SyncdayUI
import SwiftUI

/// A member's avatar in their own colour.
struct PersonAvatar: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let userId: Id?
    var size: CGFloat = 32

    var body: some View {
        Avatar(
            initials: directory.initials(of: userId), imageURL: directory.avatar(of: userId), size: size,
            ramp: theme.ramp(directory.colour(of: userId))
        )
    }
}
