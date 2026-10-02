import DayoCore
import DayoUI
import SwiftUI

struct GapRow: View {
    @Environment(\.theme) private var theme
    let gap: Gap

    var body: some View {
        HStack(spacing: Spacing.md) {
            rule
            Text("\(formatDuration(gap.endMinute - gap.startMinute)) free")
                .textVariant(.caption)
                .foregroundStyle(theme.textTertiary)
            rule
        }
        .frame(height: CardLayout.gapHeight)
        .padding(.leading, CardLayout.railWidth + Spacing.sm)
    }

    private var rule: some View {
        Rectangle().fill(theme.separator.opacity(0.7)).frame(height: 1)
    }
}
