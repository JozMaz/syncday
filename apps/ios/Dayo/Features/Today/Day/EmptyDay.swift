import DayoUI
import SwiftUI

struct EmptyDay: View {
    @Environment(\.theme) private var theme

    var body: some View {
        VStack(spacing: Spacing.md) {
            Image(systemName: "calendar.badge.plus")
                .font(.system(size: 38))
                .foregroundStyle(theme.textTertiary)
                .symbolEffect(.bounce, options: .nonRepeating)
            VStack(spacing: Spacing.xs) {
                Text("Nothing planned").textVariant(.headline).foregroundStyle(theme.textSecondary)
                Text("Tap + to block out your first activity.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textTertiary)
                    .multilineTextAlignment(.center)
            }
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.xxl * 2)
    }
}
