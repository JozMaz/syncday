import SyncdayCore
import SyncdayUI
import SwiftUI

/// Shown from a two-day run; it starts to flicker once the run is worth protecting.
struct StreakFlame: View {
    @Environment(\.theme) private var theme
    let streak: Int

    var body: some View {
        if streak >= 2 {
            let tint = Color(theme.ramp(.orange).base)
            HStack(spacing: Spacing.xs) {
                Image(systemName: "flame.fill").symbolMotion(.pulse, isActive: streak >= 3)
                Text(streak, format: .number).contentTransition(.numericText(value: Double(streak)))
            }
            .font(.system(size: 11, weight: .semibold))
            .foregroundStyle(tint)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("\(streak)-day streak")
        }
    }
}
