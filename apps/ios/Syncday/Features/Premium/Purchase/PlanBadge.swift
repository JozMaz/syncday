import SyncdayUI
import SwiftUI

/// The accent capsule beside a plan's name: "SAVE 50%", "7-DAY FREE TRIAL".
struct PlanBadge: View {
    @Environment(\.theme) private var theme
    let text: String

    var body: some View {
        Text(text.uppercased(with: .current))
            .font(.caption2.weight(.bold))
            .foregroundStyle(theme.onAccent)
            .padding(.horizontal, 7)
            .padding(.vertical, 2)
            .background(theme.accent, in: .capsule)
    }
}
