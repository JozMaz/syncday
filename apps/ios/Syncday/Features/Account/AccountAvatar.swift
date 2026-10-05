import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The signed-in person's avatar, read from the account rather than the synced
/// profiles so a change shows the moment the server answers.
struct AccountAvatar: View {
    @Environment(\.theme) private var theme
    let account: Account
    var size: CGFloat = 32

    var body: some View {
        Avatar(
            initials: initials(account.profile), imageURL: avatarURL(account.avatarUrl), size: size,
            ramp: theme.ramp(profileColour(account.profile))
        )
    }
}
