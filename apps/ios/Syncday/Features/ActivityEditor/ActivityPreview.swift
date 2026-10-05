import SyncdayCore
import SyncdayUI
import SwiftUI

/// The activity as it will look, updating as the colour and icon change.
struct ActivityPreview: View {
    @Environment(\.theme) private var theme
    let symbol: String
    let color: ColorKey

    var body: some View {
        let ramp = theme.ramp(color)
        Image(systemName: symbol)
            .font(.system(size: 34, weight: .medium))
            .foregroundStyle(Color(ramp.text))
            .contentTransition(.symbolEffect(.replace))
            .frame(width: 76, height: 76)
            .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.xl, style: .continuous))
            .glow(Color(ramp.base), opacity: 0.25)
            .frame(maxWidth: .infinity)
            .padding(.vertical, Spacing.md)
            .animation(.smooth, value: color)
            .accessibilityHidden(true)
    }
}
