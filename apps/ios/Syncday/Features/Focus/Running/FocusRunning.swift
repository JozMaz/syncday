import SyncdayCore
import SyncdayUI
import SwiftUI

/// The session under way: the dial, the rounds, and the controls.
struct FocusRunning: View {
    @Environment(\.theme) private var theme
    let focus: RunningFocus
    let controller: FocusController

    var body: some View {
        let state = focus.state
        let ramp = theme.ramp(focus.isOnBreak ? .mint : focus.color)

        ScrollView {
            VStack(spacing: Spacing.xl) {
                Text(focus.title).textVariant(.headline).foregroundStyle(theme.textSecondary)

                TimelineView(.periodic(from: state.stepStartedAt, by: 1)) { context in
                    FocusDial(focus: focus, ramp: ramp, now: context.date)
                }

                if !state.config.isContinuous {
                    RoundDots(rounds: state.config.rounds, done: focus.roundsDone, ramp: ramp)
                }

                FocusControls(
                    paused: state.isPaused,
                    ramp: ramp,
                    toggle: { state.isPaused ? controller.resume() : controller.pause() },
                    skip: { controller.skip() },
                    stop: { controller.stop() }
                )
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, Spacing.xl)
        }
        .scrollBounceBehavior(.basedOnSize)
        .animation(.smooth, value: focus.isOnBreak)
        .sensoryFeedback(.success, trigger: state.step)
        .task(id: state) {
            guard !state.isPaused else { return }
            try? await Task.sleep(for: .seconds(max(0, state.stepEndsAt.timeIntervalSinceNow)))
            if !Task.isCancelled { controller.catchUp() }
        }
    }
}
