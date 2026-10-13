import SyncdayUI
import SwiftUI

/// The one or two short lines under a tile's ring, shrunk rather than cut off
/// when a name or amount runs wide.
struct TileLabel: View {
    @Environment(\.theme) private var theme
    let title: Text
    var detail: String?
    var muted = false

    var body: some View {
        VStack(spacing: 2) {
            title
                .textVariant(.caption)
                .foregroundStyle(muted ? theme.textSecondary : theme.text)
            if let detail {
                Text(detail)
                    .font(.system(size: 11, weight: .medium))
                    .monospacedDigit()
                    .foregroundStyle(theme.textSecondary)
                    .contentTransition(.numericText())
            }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.75)
    }
}
