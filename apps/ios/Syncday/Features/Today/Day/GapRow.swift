import SyncdayCore
import SyncdayUI
import SwiftUI

/// Free time between events. A tap starts a new event there; Fill offers
/// suggestions, where filling still makes sense.
struct GapRow: View {
    @Environment(\.theme) private var theme
    @State private var taps = 0
    let gap: Gap
    let fill: (() -> Void)?
    let select: () -> Void

    var body: some View {
        Button {
            taps += 1
            select()
        } label: {
            HStack(spacing: Spacing.md) {
                rule
                Text("\(formatDuration(gap.endMinute - gap.startMinute)) free")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textTertiary)
                if let fill { FillPill(fill: fill) }
                rule
            }
            .frame(height: CardLayout.gapHeight)
            .padding(.leading, CardLayout.railWidth + Spacing.sm)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.selection, trigger: taps)
    }

    private var rule: some View {
        Rectangle().fill(theme.separator.opacity(0.7)).frame(height: 1)
    }
}
