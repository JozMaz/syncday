import SyncdayUI
import SwiftUI

/// A small mark pinned to a ring's lower corner, ringed in the background
/// colour so it reads as sitting on top. Narrow tiles have no room for a
/// badge beside their label.
struct CornerMark<Content: View>: View {
    @Environment(\.theme) private var theme
    @ViewBuilder var content: Content

    var body: some View {
        content
            .padding(2)
            .background(theme.bg, in: .circle)
            .offset(x: 3, y: 3)
    }
}
