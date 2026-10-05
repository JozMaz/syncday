import SyncdayCore
import SyncdayUI
import SwiftUI

/// The picture or initials with a camera badge, dimmed while an upload runs.
struct AvatarFace: View {
    private static let size: CGFloat = 96

    @Environment(\.theme) private var theme
    let initials: String
    let imageURL: URL?
    let colour: ColorKey
    let isBusy: Bool

    var body: some View {
        Avatar(initials: initials, imageURL: imageURL, size: Self.size, ramp: theme.ramp(colour))
            .opacity(isBusy ? 0.5 : 1)
            .overlay { if isBusy { ProgressView() } }
            .overlay(alignment: .bottomTrailing) { badge }
    }

    private var badge: some View {
        Image(systemName: "camera.fill")
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(theme.onAccent)
            .frame(width: 30, height: 30)
            .background(theme.accent, in: .circle)
            .overlay { Circle().strokeBorder(theme.bg, lineWidth: 2) }
    }
}
