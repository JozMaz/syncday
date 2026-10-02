import DayoCore
import DayoData
import DayoUI
import SwiftUI

struct NowCard: View {
    @Environment(\.theme) private var theme
    let snapshot: NowSnapshot
    let day: DaySnapshot
    let dayComplete: Bool
    let toggleDone: (DaySegment) -> Void

    var body: some View {
        Group {
            if let current = snapshot.current {
                running(current)
            } else {
                NowIdle(next: snapshot.next.map { _ in NextUp(snapshot: snapshot, day: day) }, dayComplete: dayComplete)
            }
        }
        .padding(Spacing.lg)
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassEffect(.regular, in: .rect(cornerRadius: Radius.xl))
    }

    private func running(_ current: DaySegment) -> some View {
        let activity = day.activities[current.activityId]
        let ramp = theme.ramp(activity?.color ?? .graphite)
        let done = day.mark(of: current) == .done

        return VStack(alignment: .leading, spacing: Spacing.md) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: "circle.fill")
                    .font(.system(size: 9))
                    .foregroundStyle(Color(ramp.base))
                    .symbolEffect(.pulse, isActive: !done)
                Text("NOW").textVariant(.caption).foregroundStyle(theme.textTertiary)
            }

            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack(spacing: Spacing.sm) {
                    if let activity {
                        Image(systemName: activity.symbol)
                            .font(.title3)
                            .foregroundStyle(Color(ramp.text))
                            .symbolEffect(.bounce, value: current.key)
                    }
                    Text(day.title(of: current) ?? String(localized: "Untitled"))
                        .textVariant(.display)
                        .lineLimit(1)
                }
                Text(formatRange(current.startMinute, current.endMinute))
                    .textVariant(.callout)
                    .foregroundStyle(theme.textSecondary)
            }

            VStack(spacing: Spacing.sm) {
                ProgressView(value: done ? 1 : snapshot.progress)
                    .tint(Color(ramp.base))
                    .scaleEffect(y: 2)
                    .animation(.smooth, value: done)
                HStack {
                    Text("\(formatDuration(snapshot.remainingMin)) left")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                    Spacer()
                    DoneButton(done: done, ramp: ramp) { toggleDone(current) }
                }
            }

            if snapshot.next != nil { NextUp(snapshot: snapshot, day: day) }
        }
    }
}
