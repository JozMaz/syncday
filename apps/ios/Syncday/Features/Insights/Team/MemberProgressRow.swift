import SyncdayData
import SyncdayUI
import SwiftUI

struct MemberProgressRow: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let member: MemberProgressCounts

    var body: some View {
        HStack(spacing: Spacing.md) {
            PersonAvatar(userId: member.userId, size: 28)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack {
                    Text(directory.name(of: member.userId)).textVariant(.callout).foregroundStyle(theme.text).lineLimit(1)
                    Spacer()
                    Text("\(member.done) / \(member.planned)").textVariant(.caption).foregroundStyle(theme.textSecondary)
                }
                ProgressBar(
                    value: member.planned > 0 ? Double(member.done) / Double(member.planned) : 0,
                    tint: Color(theme.ramp(directory.colour(of: member.userId)).base)
                )
            }
        }
        .listRowInsets(.vertical, Spacing.md)
        .accessibilityElement(children: .combine)
    }
}
