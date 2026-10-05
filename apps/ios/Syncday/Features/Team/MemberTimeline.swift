import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One person's day: group events in the group's colour, private time as plain grey.
struct MemberTimeline: View {
    static let nameWidth: CGFloat = 72

    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let member: MemberAvailability
    let groupId: Id

    var body: some View {
        HStack(spacing: Spacing.sm) {
            HStack(spacing: Spacing.xs) {
                PersonAvatar(userId: member.userId, size: 22)
                Text(firstName)
                    .textVariant(.caption)
                    .foregroundStyle(theme.text)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
                    .accessibilityLabel(directory.name(of: member.userId))
            }
            .frame(width: Self.nameWidth - Spacing.sm, alignment: .leading)
            bar
            if !member.shareBusy {
                Image(systemName: "eye.slash")
                    .font(.system(size: 11))
                    .foregroundStyle(theme.textTertiary)
                    .accessibilityLabel("Not sharing when they are busy")
            }
        }
        .accessibilityElement(children: .combine)
    }

    /// The column is narrow; a first name fits where a full one only shows its first letters.
    private var firstName: String {
        let name = directory.name(of: member.userId)
        return name.split(separator: " ").first.map(String.init) ?? name
    }

    private var bar: some View {
        let groupTint = Color(theme.ramp(groupColour(id: groupId)).base)
        return GeometryReader { proxy in
            ForEach(Array(member.busy.enumerated()), id: \.offset) { _, block in
                let start = TimelineScale.position(block.startMinute)
                let width = (TimelineScale.position(block.endMinute) - start) * proxy.size.width
                let isPrivate = block.title == nil
                RoundedRectangle(cornerRadius: 5)
                    .fill(isPrivate ? theme.textTertiary : groupTint)
                    .opacity(isPrivate ? 0.45 : 0.9)
                    .frame(width: max(0, width), height: proxy.size.height - 6)
                    .offset(x: start * proxy.size.width, y: 3)
            }
        }
        .frame(height: 26)
        .background(theme.surfaceSunken, in: .rect(cornerRadius: 8))
        .clipShape(.rect(cornerRadius: 8))
    }
}
