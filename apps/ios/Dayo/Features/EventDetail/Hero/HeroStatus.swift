import DayoCore
import DayoUI
import SwiftUI

/// Where this occurrence stands right now: counting down, under way, or behind you.
struct HeroStatus: View {
    let occurrence: Occurrence
    let mark: MarkOutcome?
    let ramp: Ramp
    let now: Moment

    var body: some View {
        if let mark {
            Label(mark == .done ? "Done" : "Skipped", systemImage: mark == .done ? "checkmark.circle.fill" : "forward.end.fill")
                .labelStyle(.compact)
                .textVariant(.callout)
                .foregroundStyle(Color(ramp.text))
                .symbolEffect(.bounce, value: mark)
        } else {
            let phase = phaseOf(occurrence, now)
            VStack(alignment: .leading, spacing: Spacing.sm) {
                HStack(spacing: Spacing.xs) {
                    icon(phase)
                    Text(label(phase)).textVariant(.callout).contentTransition(.numericText())
                }
                .foregroundStyle(Color(ramp.text))
                if case .running(_, let progress) = phase {
                    ProgressBar(value: progress, tint: Color(ramp.base), track: Color(ramp.border))
                }
            }
        }
    }

    @ViewBuilder
    private func icon(_ phase: OccurrencePhase) -> some View {
        switch phase {
        case .upcoming(let minutes):
            Image(systemName: minutes < minutesPerDay ? "clock" : "calendar").font(.system(size: 14))
        case .running:
            Image(systemName: "circle.fill").font(.system(size: 9)).symbolEffect(.pulse)
        case .ended(let minutes):
            Image(systemName: minutes >= minutesPerDay ? "circle.dashed" : "clock.arrow.circlepath").font(.system(size: 14))
        }
    }

    private func label(_ phase: OccurrencePhase) -> String {
        switch phase {
        case .upcoming(let minutes):
            let days = minutes / minutesPerDay
            if days == 0 { return String(localized: "Starts in \(formatDuration(minutes))") }
            return days == 1 ? String(localized: "Tomorrow") : String(localized: "In \(days) days")
        case .running(let minutesLeft, _):
            return String(localized: "\(formatDuration(minutesLeft)) left")
        case .ended(let minutes):
            if minutes >= minutesPerDay { return String(localized: "Not marked") }
            return String(localized: "Ended \(formatDuration(minutes)) ago")
        }
    }
}
