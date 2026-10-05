import SyncdayCore
import SyncdayUI
import SwiftUI

/// Hour lines across the whole slice, labelled in the left margin.
struct HourGrid: View {
    @Environment(\.theme) private var theme
    @Environment(\.displayScale) private var displayScale
    let hours: [Minutes]
    let y: (Minutes) -> CGFloat
    let labelWidth: CGFloat

    var body: some View {
        ZStack(alignment: .topLeading) {
            ForEach(hours, id: \.self) { minute in
                Rectangle()
                    .fill(theme.separator)
                    .frame(height: 1 / displayScale)
                    .padding(.leading, labelWidth)
                    .offset(y: y(minute))
                Text(formatMinutes(minute))
                    .textVariant(.mono)
                    .foregroundStyle(theme.textTertiary)
                    .offset(y: y(minute) - 8)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}
