import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The other blocks under way at the same time. Tapping one brings it to the
/// front of the card, with its own Done, Focus and Lock Screen.
struct AlsoNow: View {
    @Environment(\.theme) private var theme
    let segments: [DaySegment]
    let moment: Moment
    let day: DaySnapshot
    let choose: (DaySegment) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text("ALSO NOW").textVariant(.caption).foregroundStyle(theme.textTertiary)
            ForEach(segments, id: \.key) { segment in
                AlsoNowRow(segment: segment, remainingMin: minutesRemaining(segment, moment), day: day) {
                    choose(segment)
                }
            }
        }
    }
}

private struct AlsoNowRow: View {
    @Environment(\.theme) private var theme
    let segment: DaySegment
    let remainingMin: Int
    let day: DaySnapshot
    let action: () -> Void

    var body: some View {
        let activity = day.activities[segment.activityId]
        let ramp = theme.ramp(activity?.color ?? .graphite)
        let done = day.mark(of: segment) == .done

        Button(action: action) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: activity?.symbol ?? "circle.fill")
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color(ramp.text))
                    .frame(width: 24)
                Text(day.title(of: segment) ?? String(localized: "Untitled"))
                    .textVariant(.callout)
                    .foregroundStyle(theme.text)
                    .strikethrough(done)
                    .lineLimit(1)
                Spacer(minLength: Spacing.sm)
                if done {
                    Image(systemName: "checkmark.circle.fill").foregroundStyle(Color(ramp.base))
                } else {
                    Text("\(formatDuration(remainingMin)) left")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                }
            }
            .padding(.vertical, Spacing.xs)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
