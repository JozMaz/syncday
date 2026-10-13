import SyncdayUI
import SwiftUI

/// Before the first template: what one is and where to make it.
struct TemplatesEmpty: View {
    @Environment(\.theme) private var theme

    var body: some View {
        VStack(spacing: Spacing.md) {
            Image(systemName: "square.on.square")
                .font(.system(size: 34, weight: .semibold))
                .foregroundStyle(theme.accent)
                .frame(width: 76, height: 76)
                .background(theme.accentSoft, in: .circle)
            Text("No templates yet").textVariant(.headline).foregroundStyle(theme.text)
            Text("Plan a day you'd like to repeat, such as a workday or a weekend with the kids. Then open the templates menu on Today and choose Save day as template.")
                .textVariant(.callout)
                .foregroundStyle(theme.textSecondary)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.xxl)
    }
}
