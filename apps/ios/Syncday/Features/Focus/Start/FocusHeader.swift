import SyncdayCore
import SyncdayUI
import SwiftUI

/// The activity's symbol in a soft disc, its name, and what focus does.
struct FocusHeader: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    let meta: FocusMeta

    var body: some View {
        let ramp = theme.ramp(meta.color)

        VStack(spacing: Spacing.md) {
            Image(systemName: meta.symbol)
                .font(.system(size: 40))
                .foregroundStyle(Color(ramp.text))
                .symbolMotion(.bounce)
                .frame(width: 96, height: 96)
                .background(Color(ramp.soft), in: .circle)
                .overlay(Circle().strokeBorder(Color(ramp.border)))
                .glow(Color(ramp.base), opacity: 0.25, radius: 16, y: 6)
            Text(meta.title).textVariant(.title).foregroundStyle(theme.text)
            if LiveActivitySupport.isAvailable, entitlements.can(.liveActivity) {
                Text("Work in focused rounds with short breaks, or in one stretch. The timer keeps running on your Lock Screen.")
                    .textVariant(.callout)
                    .foregroundStyle(theme.textSecondary)
            } else {
                Text("Work in focused rounds with short breaks, or in one stretch.")
                    .textVariant(.callout)
                    .foregroundStyle(theme.textSecondary)
                if LiveActivitySupport.isAvailable { LockScreenUpsell() }
            }
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
    }
}
