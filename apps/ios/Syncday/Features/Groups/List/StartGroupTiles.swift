import SyncdayCore
import SyncdayUI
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
        return CircleTile(symbol: kind.profile.symbol, ramp: ramp, title: kind.title, markAlignment: .bottomTrailing, verticalPadding: Spacing.lg) {
            TileMark(symbol: "plus", fill: Color(ramp.base), tint: Color(ramp.onBase))
        } below: {
            Text(kind.hint)
                .textVariant(.caption)
                .foregroundStyle(theme.textSecondary)
                .multilineTextAlignment(.center)
                .lineLimit(2, reservesSpace: true)
            if !canCreate { NarrowProBadge() }
        }
        .accessibilityElement(children: .combine)
    }
}

/// Three tiles share a phone's width; when the badge would run past a tile's
/// edge (a narrow phone, larger text) only its crown is left.
private struct NarrowProBadge: View {
    @Environment(\.theme) private var theme

    var body: some View {
        ViewThatFits(in: .horizontal) {
            ProBadge()
            Image(systemName: "crown.fill")
                .font(.system(size: 10, weight: .semibold))
                .foregroundStyle(theme.accentText)
                .frame(width: 24, height: 18)
                .background(theme.accentSoft, in: .capsule)
                .accessibilityLabel("Pro")
        }
    }
}
