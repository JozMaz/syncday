import SyncdayUI
import SwiftUI

struct NowIdle: View {
    @Environment(\.theme) private var theme
    let next: NextUp?
    let dayComplete: Bool

    var body: some View {
        if dayComplete {
            HStack(spacing: Spacing.md) {
                Image(systemName: "checkmark.seal.fill")
                    .font(.system(size: 34))
                    .foregroundStyle(theme.accent)
                    .symbolMotion(.bounce)
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text("All done for today").textVariant(.title)
                    Text("Every plan is settled. Enjoy the rest of your day.")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                }
            }
        } else {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("NOTHING SCHEDULED").textVariant(.caption).foregroundStyle(theme.textTertiary)
                Text("Free right now").textVariant(.title)
                next
            }
        }
    }
}
