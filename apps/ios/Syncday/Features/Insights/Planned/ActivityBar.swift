import SyncdayCore
import SyncdayUI
import SwiftUI

/// One activity's planned time and its share of the period.
struct ActivityBar: View {
    @Environment(\.theme) private var theme
    let total: ActivityTotal
    let activity: Activity?

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)

        VStack(spacing: Spacing.xs) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: activity?.symbol ?? "circle.fill")
                    .font(.system(size: 14))
                    .foregroundStyle(Color(ramp.text))
                    .frame(width: 20)
                Text(activity?.name ?? String(localized: "Removed activity"))
                    .textVariant(.callout)
                    .foregroundStyle(theme.text)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Text(formatDuration(total.minutes)).textVariant(.callout).foregroundStyle(theme.textSecondary)
            }
            HStack(spacing: Spacing.sm) {
                ProgressBar(value: max(0.02, total.share), tint: Color(ramp.base), height: 8)
                Text(total.share, format: .percent.precision(.fractionLength(0)))
                    .textVariant(.caption)
                    .foregroundStyle(theme.textTertiary)
                    .frame(width: 38, alignment: .trailing)
            }
        }
        .listRowInsets(.vertical, Spacing.sm)
        .accessibilityElement(children: .combine)
    }
}
