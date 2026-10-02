import DayoCore
import DayoUI
import SwiftUI

/// One tap to a group of the right kind, already set up the way that kind usually runs.
struct StartGroupTiles: View {
    @Environment(Router.self) private var router
    @Environment(\.showGroupRoute) private var showGroupRoute
    @Environment(\.theme) private var theme
    let canCreate: Bool

    var body: some View {
        HStack(spacing: Spacing.sm) {
            ForEach(GroupKind.allCases, id: \.self) { kind in
                Button {
                    if canCreate { showGroupRoute(.newGroup(kind)) } else { router.present(.paywall(.largeGroups)) }
                } label: {
                    tile(kind)
                }
                .buttonStyle(.pressable(feedback: .impact(weight: .light)))
            }
        }
    }

    private func tile(_ kind: GroupKind) -> some View {
        let ramp = theme.ramp(kind.profile.color)
        return CircleTile(symbol: kind.profile.symbol, ramp: ramp, title: kind.title, markAlignment: .bottomTrailing) {
            TileMark(symbol: "plus", fill: Color(ramp.base), tint: Color(ramp.onBase))
        } below: {
            Text(kind.hint)
                .textVariant(.caption)
                .foregroundStyle(theme.textSecondary)
                .multilineTextAlignment(.center)
                .lineLimit(2, reservesSpace: true)
            if !canCreate { ProBadge() }
        }
        .accessibilityElement(children: .combine)
    }
}
