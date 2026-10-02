import SwiftUI

/// A circular progress ring with optional content in the middle.
public struct Ring<Content: View>: View {
    @Environment(\.theme) private var theme
    private let progress: Double
    private let thickness: CGFloat
    private let tint: Color
    private let track: Color?
    private let content: Content

    public init(
        progress: Double, thickness: CGFloat = 6, tint: Color, track: Color? = nil,
        @ViewBuilder content: () -> Content = { EmptyView() }
    ) {
        self.progress = progress
        self.thickness = thickness
        self.tint = tint
        self.track = track
        self.content = content()
    }

    public var body: some View {
        ZStack {
            Circle().stroke(track ?? theme.surfaceSunken, lineWidth: thickness)
            Circle()
                .trim(from: 0, to: min(1, max(0, progress)))
                .stroke(tint, style: StrokeStyle(lineWidth: thickness, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.smooth(duration: 0.6), value: progress)
            content
        }
        .padding(thickness / 2)
    }
}
