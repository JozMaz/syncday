import SyncdayCore
import SyncdayUI
import SwiftUI

struct PlannedTimeSection: View {
    @Environment(\.theme) private var theme
    let summary: RangeSummary
    let dayCount: Int

    var body: some View {
        Section("Planned time") {
            LabeledContent("Total", value: formatDuration(summary.totalMinutes))
            if dayCount > 1 {
                LabeledContent("Average per day", value: formatDuration(dailyAverage(summary.totalMinutes, dayCount)))
            }
        }
        .contentTransition(.numericText())
        .listRowBackground(theme.surface)
    }
}
