import SyncdayCore
import SyncdayUI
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
                Image(systemName: activity.symbol).font(.system(size: 16, weight: .semibold)).foregroundStyle(Color(ramp.text))
            }
            Text(title ?? activity?.name ?? String(localized: "Untitled"))
                .textVariant(.headline)
                .strikethrough(style.struck)
                .foregroundStyle(theme.text)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let badge = style.badge {
                Image(systemName: badge)
                    .font(.system(size: 14, weight: .semibold))
                    .foregroundStyle(Color(ramp.base))
                    .symbolMotion(.bounce, trigger: badge)
            }
        }
    }
}
