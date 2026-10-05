import SyncdayCore
import SyncdayUI
import SwiftUI

/// Shown only when the occurrence clashes with something on its day.
struct OverlapSection: View {
    let overlaps: EventOverlaps?
    let open: (EventRoute) -> Void

    var body: some View {
        if let overlaps, !overlaps.entries.isEmpty {
            let count = overlaps.entries.count
            Section {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    OverlapSummary(overlaps: overlaps)
                    OverlapDayView(overlaps: overlaps, open: open)
                }
                .padding(.vertical, Spacing.sm)

                ForEach(overlaps.entries) { entry in
                    NavigationLink(value: EventRoute.detail(ruleId: entry.segment.ruleId, date: entry.segment.occurrenceDate)) {
                        OverlapRow(entry: entry)
                    }
                }
            } header: {
                Text(count == 1 ? "Overlaps with 1 event" : "Overlaps with \(count) events")
            } footer: {
                Text("Tap an event to open it.")
            }
            .themedRows()
        }
    }
}
