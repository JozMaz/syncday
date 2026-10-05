import SyncdayCore
import SyncdayUI
import SwiftUI

/// One clashing event: what it is, when it runs, and the part it shares.
struct OverlapRow: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let entry: OverlapEntry

    private static let tile: CGFloat = 38

    var body: some View {
        let ramp = theme.ramp(entry.item.activity?.color ?? theme.accentKey)
        let segment = entry.segment
        let when = formatRange(segment.startMinute, segment.endMinute)
        let group = directory.group(segment.groupId)?.group.name

        HStack(spacing: Spacing.md) {
            Image(systemName: entry.item.activity?.symbol ?? "calendar")
                .font(.system(size: 17, weight: .semibold))
                .foregroundStyle(Color(ramp.text))
                .frame(width: Self.tile, height: Self.tile)
                .background(Color(ramp.soft), in: .circle)

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(entry.item.title).textVariant(.headline).foregroundStyle(theme.text).lineLimit(1)
                Text(group.map { "\(when) · \($0)" } ?? when)
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .lineLimit(1)
                OverlapPill(window: entry.window, event: segment)
            }
        }
        .padding(.vertical, Spacing.xs)
    }
}
