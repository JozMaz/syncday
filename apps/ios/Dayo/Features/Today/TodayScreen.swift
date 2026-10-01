import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// A first cut of Today: the day's blocks from the local store, live. The full
/// screen (week strip, Now card, habits, gaps) is built on top of this.
struct TodayScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme
    @State private var day = DaySnapshot()
    private let date = today(in: .current)

    var body: some View {
        NavigationStack {
            List {
                if day.segments.isEmpty {
                    ContentUnavailableView(
                        "Nothing planned", systemImage: "calendar.badge.plus",
                        description: Text("Tap + to block out your first activity.")
                    )
                    .listRowBackground(Color.clear)
                }
                ForEach(day.segments) { segment in
                    SegmentRow(segment: segment, activity: day.activities[segment.activityId])
                }
            }
            .scrollContentBackground(.hidden)
            .background(theme.bg)
            .navigationTitle("Today")
        }
        .task {
            let date = date
            do {
                for try await next in environment.database.values({ db in try DaySnapshot.fetch(db, on: date) }) {
                    day = next
                }
            } catch {}
        }
    }
}

private struct SegmentRow: View {
    @Environment(\.theme) private var theme
    let segment: DaySegment
    let activity: Activity?

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)
        HStack(spacing: Spacing.md) {
            Image(systemName: activity?.symbol ?? "circle")
                .foregroundStyle(Color(ramp.text))
                .frame(width: 32, height: 32)
                .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.sm))
            VStack(alignment: .leading, spacing: 2) {
                Text(segment.title ?? activity?.name ?? "").textVariant(.headline)
                Text(formatRange(segment.startMinute, segment.endMinute))
                    .textVariant(.mono)
                    .foregroundStyle(theme.textSecondary)
            }
        }
        .listRowBackground(theme.surface)
    }
}
