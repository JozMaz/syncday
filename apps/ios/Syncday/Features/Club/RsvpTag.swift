import SyncdayCore
import SyncdayUI
import SwiftUI

/// "5 going" on a card, once anyone has answered.
struct RsvpTag: View {
    @Environment(\.theme) private var theme
    let going: Int

    var body: some View {
        if going > 0 {
            HStack(spacing: Spacing.xs) {
                Image(systemName: "checkmark.circle.fill").font(.system(size: 10, weight: .semibold))
                Text("\(going) going").font(.caption2.weight(.medium))
            }
            .foregroundStyle(Color(theme.ramp(.green).text))
            .contentTransition(.numericText())
            .animation(.smooth, value: going)
        }
    }
}
