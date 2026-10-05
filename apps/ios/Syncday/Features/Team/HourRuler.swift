import SyncdayUI
import SwiftUI

/// Every other hour along the top of the timelines.
struct HourRuler: View {
    @Environment(\.theme) private var theme

    var body: some View {
        GeometryReader { proxy in
            ForEach(TimelineScale.hourMarks, id: \.self) { hour in
                Text("\(hour)")
                    .font(.system(size: 10, weight: .medium).monospacedDigit())
                    .foregroundStyle(theme.textTertiary)
                    .position(x: proxy.size.width * TimelineScale.position(hour * 60), y: proxy.size.height / 2)
            }
        }
        .frame(height: 14)
        .accessibilityHidden(true)
    }
}
