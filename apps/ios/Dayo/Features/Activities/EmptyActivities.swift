import DayoUI
import SwiftUI

struct EmptyActivities: View {
    @Environment(\.theme) private var theme
    let create: () -> Void

    var body: some View {
        VStack(spacing: Spacing.lg) {
            Image(systemName: "square.grid.2x2")
                .font(.system(size: 38))
                .foregroundStyle(theme.textTertiary)
                .symbolEffect(.bounce, options: .nonRepeating)
            VStack(spacing: Spacing.xs) {
                Text("No activities yet").textVariant(.headline).foregroundStyle(theme.textSecondary)
                Text("Activities are the building blocks of your day.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textTertiary)
                    .multilineTextAlignment(.center)
            }
            Button("New activity", systemImage: "plus", action: create)
                .buttonStyle(.glassProminent)
        }
        .padding(Spacing.gutter)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}
