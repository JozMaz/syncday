import DayoCore
import DayoUI
import SwiftUI

/// The share of settled events that got done, the best day, and time focused.
struct CompletionCard: View {
    @Environment(\.theme) private var theme
    let review: PeriodReview

    var body: some View {
        HStack(spacing: Spacing.lg) {
            Ring(progress: review.rate ?? 0, thickness: 10, tint: theme.accent) {
                Text(review.rate.map { $0.formatted(.percent.precision(.fractionLength(0))) } ?? "–")
                    .textVariant(.title)
                    .foregroundStyle(theme.text)
                    .contentTransition(.numericText())
            }
            .frame(width: 92, height: 92)

            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("\(review.total.done) of \(review.total.total) done")
                    .textVariant(.headline)
                    .foregroundStyle(theme.text)
                    .contentTransition(.numericText())
                if let best = review.bestDay {
                    detail(
                        "Best day: \(toInstant(best.date, 0, in: .current).formatted(.dateTime.weekday(.wide)))",
                        symbol: "trophy.fill", tint: .amber, bounce: true
                    )
                }
                if review.focusMinutes > 0 {
                    detail("\(formatDuration(review.focusMinutes)) focused", symbol: "timer", tint: .coral)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(.vertical, Spacing.sm)
    }

    private func detail(_ text: LocalizedStringKey, symbol: String, tint: ColorKey, bounce: Bool = false) -> some View {
        HStack(spacing: Spacing.xs) {
            Image(systemName: symbol)
                .font(.system(size: 12))
                .foregroundStyle(Color(theme.ramp(tint).base))
                .symbolEffect(.bounce, options: .nonRepeating, isActive: bounce)
            Text(text).textVariant(.caption).foregroundStyle(theme.textSecondary)
        }
    }
}
