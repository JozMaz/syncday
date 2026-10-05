import SyncdayUI
import SwiftUI

/// Stop, play or pause, and skip to the next step.
struct FocusControls: View {
    @Environment(\.theme) private var theme
    let paused: Bool
    let ramp: Ramp
    let toggle: () -> Void
    let skip: () -> Void
    let stop: () -> Void

    var body: some View {
        HStack(spacing: Spacing.xl) {
            RoundButton(title: "Stop", symbol: "xmark", size: 56, fill: theme.surface, tint: theme.text, action: stop)
            RoundButton(
                title: paused ? "Resume" : "Pause", symbol: paused ? "play.fill" : "pause.fill", size: 84,
                fill: Color(ramp.base), tint: Color(ramp.onBase), trigger: paused, action: toggle
            )
            .glow(Color(ramp.base))
            RoundButton(title: "Skip", symbol: "forward.end.fill", size: 56, fill: theme.surface, tint: theme.text, action: skip)
        }
    }
}
