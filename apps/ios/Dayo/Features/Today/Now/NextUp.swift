import DayoCore
import DayoData
import DayoUI
import SwiftUI

struct NextUp: View {
    @Environment(\.theme) private var theme
    let snapshot: NowSnapshot
    let day: DaySnapshot

    var body: some View {
        if let next = snapshot.next {
            let title = day.title(of: next) ?? String(localized: "Untitled")
            Label("\(title) in \(formatDuration(snapshot.untilNextMin ?? 0))", systemImage: "arrow.down")
                .labelStyle(.compact)
                .textVariant(.caption)
                .foregroundStyle(theme.textSecondary)
                .lineLimit(1)
        }
    }
}
