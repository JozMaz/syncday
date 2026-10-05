import SwiftUI

/// Initials on a tinted disc, with the provider's picture when there is one.
public struct Avatar: View {
    @Environment(\.theme) private var theme
    private let initials: String
    private let imageURL: URL?
    private let size: CGFloat
    private let ramp: Ramp?

    public init(initials: String, imageURL: URL? = nil, size: CGFloat = 32, ramp: Ramp? = nil) {
        self.initials = initials
        self.imageURL = imageURL
        self.size = size
        self.ramp = ramp
    }

    public var body: some View {
        Group {
            if let imageURL {
                AsyncImage(url: imageURL) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    disc
                }
            } else {
                disc
            }
        }
        .frame(width: size, height: size)
        .clipShape(.circle)
        .accessibilityHidden(true)
    }

    private var disc: some View {
        Text(initials)
            .font(.system(size: (size * 0.38).rounded(), weight: .semibold))
            .foregroundStyle(ramp.map { Color($0.text) } ?? theme.textSecondary)
            .frame(width: size, height: size)
            .background(ramp.map { Color($0.soft) } ?? theme.surfaceSunken)
    }
}
