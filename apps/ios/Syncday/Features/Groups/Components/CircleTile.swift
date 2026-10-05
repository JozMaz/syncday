import SyncdayUI
import SwiftUI

/// A tile with a round coloured icon, like a contact card's actions. A small
/// mark can sit on the icon's corner; anything else goes under the title.
struct CircleTile<Mark: View, Below: View>: View {
    @Environment(\.theme) private var theme
    let symbol: String
    let ramp: Ramp
    let title: LocalizedStringResource
    var markAlignment: Alignment = .topTrailing
    var titleVariant: TextVariant = .callout
    var verticalPadding = Spacing.md
    @ViewBuilder var mark: Mark
    @ViewBuilder var below: Below

    var body: some View {
        VStack(spacing: Spacing.sm) {
            Image(systemName: symbol)
                .font(.system(size: 19))
                .foregroundStyle(Color(ramp.text))
                .frame(width: 44, height: 44)
                .background(Color(ramp.soft), in: .circle)
                .overlay(alignment: markAlignment) {
                    mark.offset(x: 5, y: markAlignment == .topTrailing ? -3 : 4)
                }
            Text(title)
                .textVariant(titleVariant)
                .foregroundStyle(theme.text)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .padding(.horizontal, Spacing.xs)
            below
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, verticalPadding)
        .padding(.horizontal, Spacing.xs)
        .background(theme.surface, in: .rect(cornerRadius: Radius.lg))
        .contentShape(.rect(cornerRadius: Radius.lg))
    }
}

/// The small filled disc on a tile's icon: a crown for Pro, a plus for "start one".
struct TileMark: View {
    @Environment(\.theme) private var theme
    let symbol: String
    let fill: Color
    let tint: Color

    var body: some View {
        Image(systemName: symbol)
            .font(.system(size: 9, weight: .bold))
            .foregroundStyle(tint)
            .frame(width: 20, height: 20)
            .background(fill, in: .circle)
            .overlay(Circle().strokeBorder(theme.surface, lineWidth: 2))
    }
}
