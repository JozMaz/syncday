import DayoCore
import DayoUI
import SwiftUI

/// Who has said yes or maybe, as faces.
struct RsvpAttendees: View {
    @Environment(\.theme) private var theme
    let summary: RsvpSummary

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            ForEach([RsvpAnswer.going, .maybe], id: \.self) { answer in
                if !summary[answer].isEmpty {
                    HStack(alignment: .firstTextBaseline, spacing: Spacing.sm) {
                        Text(answer.title)
                            .textVariant(.caption)
                            .foregroundStyle(theme.textSecondary)
                            .frame(width: 52, alignment: .leading)
                        WrapLayout(spacing: 6, lineSpacing: 6) {
                            ForEach(summary[answer], id: \.self) { userId in
                                PersonAvatar(userId: userId, size: 26)
                            }
                        }
                    }
                }
            }
        }
        .padding(.vertical, Spacing.xs)
    }
}
