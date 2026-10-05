import SyncdayCore
import SyncdayUI
import SwiftUI

/// How much of the event is shared, in one line above the day view.
struct OverlapSummary: View {
    @Environment(\.theme) private var theme
    let overlaps: EventOverlaps

    var body: some View {
        let segment = overlaps.focus.segment
        let total = segment.endMinute - segment.startMinute
        let clashing = mergeSpans(overlaps.entries.map(\.window)).reduce(0) { $0 + $1.endMinute - $1.startMinute }

        Group {
            if clashing >= total {
                Text("The whole event overlaps with something else").foregroundStyle(theme.danger)
            } else {
                let shared = Text(formatDuration(clashing)).foregroundStyle(theme.danger)
                Text("\(shared) of \(formatDuration(total)) overlaps with something else")
                    .foregroundStyle(theme.textSecondary)
            }
        }
        .textVariant(.callout)
    }
}
