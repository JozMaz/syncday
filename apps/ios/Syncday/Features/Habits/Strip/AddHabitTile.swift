import SyncdayUI
import SwiftUI

struct AddHabitTile: View {
    @Environment(\.theme) private var theme
    let locked: Bool
    let action: () -> Void

    var body: some View {
        TileFrame(feedback: .selection, action: action) {
            Circle()
                .strokeBorder(theme.separator, style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
                .frame(width: TileLayout.ring, height: TileLayout.ring)
                .overlay {
                    Image(systemName: locked ? "lock.fill" : "plus")
                        .font(.system(size: 20, weight: .medium))
                        .foregroundStyle(theme.textTertiary)
                        .contentTransition(.symbolEffect(.replace))
                }
            TileLabel(title: Text("Add"), muted: true)
        }
        .accessibilityLabel(locked ? Text("Add habit, Pro") : Text("Add habit"))
    }
}
