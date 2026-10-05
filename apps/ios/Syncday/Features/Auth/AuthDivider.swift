import SyncdayUI
import SwiftUI

struct AuthDivider: View {
    @Environment(\.theme) private var theme
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        HStack(spacing: Spacing.md) {
            line
            Text("or").textVariant(.caption).foregroundStyle(theme.textTertiary)
            line
        }
    }

    private var line: some View {
        Rectangle().fill(theme.separator).frame(height: 1 / displayScale)
    }
}
