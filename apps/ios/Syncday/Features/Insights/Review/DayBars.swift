import Charts
import SyncdayCore
import SyncdayUI
import SwiftUI

/// Planned as the track, done as the fill, one bar per day.
struct DayBars: View {
    @Environment(\.theme) private var theme
    let days: [DayReview]

    var body: some View {
        let most = max(1, days.map(\.total).max() ?? 0)
        let labelled = days.count <= 7

        Chart(days, id: \.date) { day in
            BarMark(
                x: .value("Day", day.date.description),
                yStart: .value("Start", 0),
                yEnd: .value("Planned", max(Double(day.total), Double(most) / 18))
            )
            .foregroundStyle(theme.surfaceSunken)
            .cornerRadius(4)

            if day.done > 0 {
                BarMark(x: .value("Day", day.date.description), yStart: .value("Start", 0), yEnd: .value("Done", day.done))
                    .foregroundStyle(theme.accent)
                    .cornerRadius(4)
            }
        }
        .chartYScale(domain: 0...Double(most))
        .chartYAxis(.hidden)
        .chartXAxis {
            if labelled {
                AxisMarks { value in
                    AxisValueLabel {
                        Text(value.as(String.self).flatMap(LocalDate.init(parsing:))?.weekday.letter ?? "")
                            .font(.system(size: 10, weight: .medium))
                            .foregroundStyle(theme.textTertiary)
                    }
                }
            }
        }
        .chartXAxis(labelled ? .visible : .hidden)
        .frame(height: labelled ? 90 : 72)
        .listRowInsets(.vertical, Spacing.lg)
        .animation(.smooth, value: days)
        .accessibilityElement()
        .accessibilityLabel(Text("Done per day"))
        .accessibilityValue(Text(days.map { "\($0.date.weekday.longName) \($0.done)/\($0.total)" }.joined(separator: ", ")))
    }
}
