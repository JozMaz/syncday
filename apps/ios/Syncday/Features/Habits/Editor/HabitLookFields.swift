import SyncdayCore
import SyncdayUI
import SwiftUI

struct HabitLookFields: View {
    @Binding var draft: HabitDraft

    var body: some View {
        Section("Look") {
            ColorSwatches($draft.color).padding(.vertical, Spacing.xs)
            SymbolField(symbol: $draft.symbol, color: draft.color)
        }
        .themedRows()
    }
}
