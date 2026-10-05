import SyncdayCore
import SyncdayUI
import SwiftUI

/// Done fills in the event's colour, skipped is a grey dash, missed an empty ring.
struct HistoryDot: View {
    @Environment(\.theme) private var theme
    let state: HistoryState
    let ramp: Ramp

    private static let size: CGFloat = 16

    var body: some View {
        Circle()
            .fill(fill)
            .strokeBorder(stroke, lineWidth: 1.5)
            .overlay { mark }
            .frame(width: Self.size, height: Self.size)
            .accessibilityLabel(label)
    }

    private var label: LocalizedStringKey {
        switch state {
        case .done: "Done"
        case .skipped: "Skipped"
        case .missed: "Missed"
        }
    }

    private var fill: Color {
        switch state {
        case .done: Color(ramp.base)
        case .skipped: theme.surfaceSunken
        case .missed: .clear
        }
    }

    private var stroke: Color {
        switch state {
        case .done: Color(ramp.base)
        case .skipped: theme.surfaceSunken
        case .missed: Color(ramp.border)
        }
    }

    @ViewBuilder
    private var mark: some View {
        switch state {
        case .done:
            Image(systemName: "checkmark").font(.system(size: 8, weight: .bold)).foregroundStyle(Color(ramp.onBase))
        case .skipped:
            Capsule().fill(theme.textTertiary).frame(width: 6, height: 1.5)
        case .missed:
            EmptyView()
        }
    }
}
