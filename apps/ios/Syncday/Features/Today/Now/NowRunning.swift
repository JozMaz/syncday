import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The event under way: how far through it you are, ticking it off, and what follows.
struct NowRunning: View {
    @Environment(\.theme) private var theme
    let snapshot: NowSnapshot
    let current: DaySegment
    let moment: Moment
    let day: DaySnapshot
    let done: Bool
    let toggleDone: () -> Void
    let choose: (DaySegment) -> Void

    var body: some View {
        let activity = day.activities[current.activityId]
        let ramp = theme.ramp(activity?.color ?? .graphite)
        let title = day.title(of: current) ?? String(localized: "Untitled")

        VStack(alignment: .leading, spacing: Spacing.md) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: "circle.fill")
                    .font(.system(size: 9))
                    .foregroundStyle(Color(ramp.base))
                    .symbolMotion(.pulse, isActive: !done)
                Text("NOW").textVariant(.caption).foregroundStyle(theme.textTertiary)
            }

            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack(spacing: Spacing.sm) {
                    if let activity {
                        Image(systemName: activity.symbol)
                            .font(.system(size: 20, weight: .semibold))
                            .foregroundStyle(Color(ramp.text))
                            .symbolMotion(.bounce, trigger: current.key)
                    }
                    Text(title).textVariant(.display).foregroundStyle(theme.text).lineLimit(1)
                }
                Text(formatRange(current.startMinute, current.endMinute))
                    .textVariant(.callout)
                    .foregroundStyle(theme.textSecondary)
            }

            VStack(spacing: Spacing.sm) {
                ProgressBar(value: done ? 1 : snapshot.progress, tint: Color(ramp.base), height: 8)
                HStack {
                    Text("\(formatDuration(snapshot.remainingMin)) left")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                    Spacer()
                    DoneButton(done: done, ramp: ramp, action: toggleDone)
                }
            }

            NowActions(segment: current, activity: activity, title: title, ramp: ramp)

            if snapshot.running.count > 1 {
                AlsoNow(segments: Array(snapshot.running.dropFirst()), moment: moment, day: day, choose: choose)
            }

            if snapshot.next != nil { NextUp(snapshot: snapshot, day: day) }
        }
    }
}
