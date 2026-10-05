import SwiftUI
import WidgetKit

/// The Lock Screen's wide slot: the block that is on, or the next one.
struct RectangularDayView: View {
    let entry: DayEntry

    var body: some View {
        if let current = entry.current {
            VStack(alignment: .leading, spacing: 1) {
                Label(current.title, systemImage: current.symbol).font(.headline).lineLimit(1)
                Text("until \(current.endsAt, style: .time)").font(.caption)
                ProgressView(timerInterval: current.startsAt...current.endsAt, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
            }
        } else if let next = entry.next {
            VStack(alignment: .leading, spacing: 1) {
                Text("NEXT").font(.caption2.weight(.semibold))
                Label(next.title, systemImage: next.symbol).font(.headline).lineLimit(1)
                Text(next.range).font(.caption).monospacedDigit()
            }
        } else {
            Text("Nothing scheduled").font(.caption)
        }
    }
}

/// The line above the Lock Screen clock.
struct InlineDayView: View {
    let entry: DayEntry

    var body: some View {
        if let current = entry.current {
            Label("\(current.title) until \(current.endsAt, style: .time)", systemImage: current.symbol)
        } else if let next = entry.next {
            Label("\(next.title) at \(next.startsAt, style: .time)", systemImage: next.symbol)
        } else {
            Text("Nothing scheduled")
        }
    }
}
