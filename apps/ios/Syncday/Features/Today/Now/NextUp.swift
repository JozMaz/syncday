import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct NextUp: View {
    @Environment(\.theme) private var theme
    let snapshot: NowSnapshot
    let day: DaySnapshot

    var body: some View {
        if let next = snapshot.next {
            let title = day.title(of: next) ?? String(localized: "Untitled")
            HStack(spacing: Spacing.sm) {
                Image(systemName: "arrow.down").font(.system(size: 12, weight: .semibold))
                Text("\(title) in \(formatDuration(snapshot.untilNextMin ?? 0))").textVariant(.caption).lineLimit(1)
            }
            .foregroundStyle(theme.textSecondary)
        }
    }
}
