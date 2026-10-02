import DayoCore
import DayoUI
import SwiftUI

struct CardTitleRow: View {
    @Environment(\.theme) private var theme
    let title: String?
    let activity: Activity?
    let ramp: Ramp
    let style: CardStyle

    var body: some View {
        HStack(spacing: Spacing.sm) {
            if let activity {
                Image(systemName: activity.symbol).font(.subheadline).foregroundStyle(Color(ramp.text))
            }
            Text(title ?? activity?.name ?? String(localized: "Untitled"))
                .textVariant(.headline)
                .strikethrough(style.struck)
                .foregroundStyle(theme.text)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let badge = style.badge {
                Image(systemName: badge)
                    .font(.caption)
                    .foregroundStyle(Color(ramp.base))
                    .symbolEffect(.bounce, value: badge)
            }
        }
    }
}
