import SwiftUI

public struct ProgressBar: View {
    @Environment(\.theme) private var theme
    private let value: Double
    private let tint: Color?
    private let track: Color?
    private let height: CGFloat

    public init(value: Double, tint: Color? = nil, track: Color? = nil, height: CGFloat = 6) {
        self.value = value
        self.tint = tint
        self.track = track
        self.height = height
    }

    public var body: some View {
        Capsule()
            .fill(track ?? theme.surfaceSunken)
            .overlay(alignment: .leading) {
                GeometryReader { proxy in
                    Capsule()
                        .fill(tint ?? theme.accent)
                        .frame(width: proxy.size.width * min(1, max(0, value)))
                }
            }
            .frame(height: height)
            .animation(.smooth(duration: 0.6), value: value)
            .accessibilityElement()
            .accessibilityValue(Text(value, format: .percent.precision(.fractionLength(0))))
    }
}
