import SyncdayCore
import SwiftUI

struct TimerBanner: View {
    let timer: FocusTimer

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 10) {
                TimerSymbol(timer: timer, size: 22)
                VStack(alignment: .leading, spacing: 2) {
                    Caption(LocalizedStringKey(timer.label))
                    Text(timer.title).font(.system(size: 17, weight: .bold)).lineLimit(1)
                }
                Spacer(minLength: 8)
                TimerClock(timer: timer, size: 28)
            }
            TimerBar(timer: timer)
        }
    }
}

struct TimerSymbol: View {
    @Environment(\.widgetTint) private var tint
    let timer: FocusTimer
    let size: CGFloat

    var body: some View {
        Image(systemName: timer.symbol).font(.system(size: size, weight: .semibold)).foregroundStyle(tint.base(timer.color))
    }
}

/// Counts down on its own; paused, it shows where it stopped instead.
struct TimerClock: View {
    @Environment(\.widgetTint) private var tint
    let timer: FocusTimer
    let size: CGFloat

    var body: some View {
        Group {
            if let paused = timer.pausedLabel {
                Text(paused).foregroundStyle(.secondary)
            } else {
                Text(timerInterval: timer.startsAt...timer.endsAt, countsDown: true).foregroundStyle(tint.base(timer.color))
            }
        }
        .font(.system(size: size, weight: .semibold))
        .monospacedDigit()
        .multilineTextAlignment(.trailing)
    }
}

struct TimerBar: View {
    @Environment(\.widgetTint) private var tint
    let timer: FocusTimer

    var body: some View {
        if timer.pausedLabel == nil {
            ProgressView(timerInterval: timer.startsAt...timer.endsAt, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                .tint(tint.base(timer.color))
        }
    }
}
