import SyncdayCore
import SyncdayUI
import SwiftUI

/// What a free account sees: the water goal, shown but locked.
struct WaterTeaser: View {
    @Environment(\.theme) private var theme
    let action: () -> Void

    var body: some View {
        let ramp = theme.ramp(.sky)
        TileFrame(feedback: .selection, action: action) {
            Ring(progress: 0.35, tint: Color(ramp.base), track: Color(ramp.soft)) {
                Image(systemName: "drop.fill")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(Color(ramp.text))
                    .symbolMotion(.wave)
            }
            .frame(width: TileLayout.ring, height: TileLayout.ring)
            .overlay(alignment: .bottomTrailing) {
                CornerMark {
                    Image(systemName: "crown.fill")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(theme.accentText)
                        .frame(width: 18, height: 18)
                        .background(theme.accentSoft, in: .circle)
                }
            }
            TileLabel(title: Text("Water"))
        }
        .accessibilityLabel(Text("Water goal, Pro"))
    }
}
