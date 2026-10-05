import SyncdayCore
import SyncdayUI
import SwiftUI

/// The colour a group is known by everywhere: switcher, cards, badges.
struct GroupDot: View {
    @Environment(\.theme) private var theme
    let groupId: Id
    var size: CGFloat = 8

    var body: some View {
        Circle().fill(Color(theme.ramp(groupColour(id: groupId)).base)).frame(width: size, height: size)
    }
}
