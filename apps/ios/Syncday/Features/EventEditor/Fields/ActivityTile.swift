import SyncdayCore
import SyncdayUI
import SwiftUI

enum TileMetrics {
    static let radius: CGFloat = 17
    static let ringWidth: CGFloat = 2.5
    /// Gap between the tile and its selection ring.
    static let ringGap: CGFloat = 4
    static let labelSize: CGFloat = 11
}

/// Every tile keeps the same fill; selection is a ring around it. Swapping the
/// fill instead only shifts saturation, which is unreadable on pale colours.
struct ActivityTile: View {
    @Environment(\.theme) private var theme
    let activity: Activity
    let selected: Bool
    let action: () -> Void

    var body: some View {
        let ramp = theme.ramp(activity.color)
        Button(action: action) {
            VStack(spacing: Spacing.xs) {
                RoundedRectangle(cornerRadius: TileMetrics.radius - TileMetrics.ringGap - TileMetrics.ringWidth, style: .continuous)
                    .fill(Color(ramp.soft))
                    .overlay {
                        Image(systemName: activity.symbol)
                            .font(.title3.weight(.semibold))
                            .foregroundStyle(Color(ramp.text))
                            .symbolEffect(.bounce, value: selected)
                    }
                    .padding(TileMetrics.ringGap + TileMetrics.ringWidth)
                    .overlay {
                        RoundedRectangle(cornerRadius: TileMetrics.radius, style: .continuous)
                            .strokeBorder(Color(ramp.base), lineWidth: TileMetrics.ringWidth)
                            .opacity(selected ? 1 : 0)
                    }
                    .aspectRatio(1, contentMode: .fit)
                Text(activity.name)
                    .font(.system(size: TileMetrics.labelSize, weight: selected ? .semibold : .medium))
                    .foregroundStyle(selected ? theme.text : theme.textSecondary)
                    .lineLimit(1)
            }
        }
        .buttonStyle(.pressable)
        .animation(.snappy, value: selected)
        .accessibilityLabel(activity.name)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// Opens the activity editor; whatever it creates becomes the pick.
struct CreateActivityTile: View {
    @Environment(\.theme) private var theme
    @State private var taps = 0
    let action: () -> Void

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            VStack(spacing: Spacing.xs) {
                RoundedRectangle(cornerRadius: TileMetrics.radius, style: .continuous)
                    .fill(theme.surfaceSunken)
                    .overlay {
                        RoundedRectangle(cornerRadius: TileMetrics.radius, style: .continuous)
                            .strokeBorder(theme.separator, style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
                    }
                    .overlay {
                        Image(systemName: "plus").font(.title3.weight(.semibold)).foregroundStyle(theme.textSecondary)
                    }
                    .aspectRatio(1, contentMode: .fit)
                Text("New")
                    .font(.system(size: TileMetrics.labelSize, weight: .medium))
                    .foregroundStyle(theme.textSecondary)
                    .lineLimit(1)
            }
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: taps)
        .accessibilityLabel("New activity")
    }
}
