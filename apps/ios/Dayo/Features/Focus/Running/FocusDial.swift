import DayoCore
import DayoUI
import SwiftUI

/// The countdown in a ring that fills as the step runs.
struct FocusDial: View {
    @Environment(\.theme) private var theme
    let focus: RunningFocus
    let ramp: Ramp
    let now: Date

    var body: some View {
        let state = focus.state
        let left = state.remaining(now: now)
        let clock = formatClock(left)

        Ring(progress: 1 - left / (TimeInterval(state.currentStep.minutes) * 60), thickness: 14, tint: Color(ramp.base), track: Color(ramp.soft)) {
            VStack(spacing: Spacing.xs) {
                Image(systemName: focus.stepSymbol)
                    .font(.system(size: 26))
                    .foregroundStyle(Color(ramp.text))
                    .contentTransition(.symbolEffect(.replace))
                    .symbolEffect(.pulse, isActive: !state.isPaused)
                    .symbolEffect(.bounce, value: state.step)
                Text(clock)
                    .font(.system(size: 54, weight: .bold, design: .rounded))
                    .monospacedDigit()
                    .foregroundStyle(theme.text)
                    .contentTransition(.numericText(countsDown: true))
                    .animation(.snappy, value: clock)
                Text(state.isPaused ? String(localized: "Paused") : label)
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .contentTransition(.opacity)
            }
        }
        .frame(width: 260, height: 260)
        .accessibilityElement(children: .combine)
    }

    private var label: String {
        let step = focus.state.currentStep
        switch step.phase {
        case .longBreak: return String(localized: "Long break")
        case .break: return String(localized: "Short break")
        case .focus where focus.state.config.isContinuous: return String(localized: "No breaks")
        case .focus: return String(localized: "Round \(step.round) of \(focus.state.config.rounds)")
        }
    }
}
