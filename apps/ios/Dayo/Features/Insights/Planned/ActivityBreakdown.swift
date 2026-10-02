import DayoCore
import DayoUI
import SwiftUI

/// Planned time per activity, largest first.
struct ActivityBreakdown: View {
    @Environment(\.theme) private var theme
    let summary: RangeSummary
    let activities: [Id: Activity]

    var body: some View {
        Section {
            if summary.totals.isEmpty {
                Text("No activities yet")
                    .textVariant(.body)
                    .foregroundStyle(theme.textTertiary)
                    .padding(.vertical, Spacing.sm)
            } else {
                ForEach(summary.totals, id: \.activityId) { total in
                    ActivityBar(total: total, activity: activities[total.activityId])
                }
            }
        } header: {
            Text("By activity")
        } footer: {
            if summary.totals.isEmpty { Text("Nothing planned in this period yet.") }
        }
        .listRowBackground(theme.surface)
    }
}
