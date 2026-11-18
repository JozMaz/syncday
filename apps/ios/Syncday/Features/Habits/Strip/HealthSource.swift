import SyncdayUI
import SwiftUI

/// Under a steps tile whose count comes from Apple Health, so it is plain
/// where the number is from and why a tap updates rather than adds.
struct HealthSource: View {
    @Environment(\.theme) private var theme

    var body: some View {
        Text("Apple Health")
            .font(.system(size: 10, weight: .semibold))
            .foregroundStyle(theme.textTertiary)
            .lineLimit(1)
            .minimumScaleFactor(0.75)
    }
}
