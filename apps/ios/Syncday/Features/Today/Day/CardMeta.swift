import SyncdayCore
import SyncdayUI
import SwiftUI

/// How long, whether this day was changed from the series, and what it clashes with.
struct CardMeta: View {
    @Environment(\.theme) private var theme
    let duration: Int
    let edited: Bool
    let conflictText: String?
    let ramp: Ramp

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Text(formatDuration(duration)).textVariant(.caption).foregroundStyle(theme.textSecondary).fixedSize()
            if edited {
                Text("Edited").textVariant(.caption).foregroundStyle(Color(ramp.text)).fixedSize()
            }
            ConflictNote(text: conflictText)
        }
    }
}
