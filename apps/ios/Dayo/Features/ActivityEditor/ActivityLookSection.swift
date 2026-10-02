import DayoCore
import DayoUI
import SwiftUI

struct ActivityLookSection: View {
    @Environment(\.theme) private var theme
    @Binding var form: ActivityForm
    let editable: Bool

    var body: some View {
        Section("Look") {
            ColorSwatches($form.color)
                .padding(.vertical, Spacing.sm)
            SymbolField(symbol: $form.symbol, color: form.color)
        }
        .listRowBackground(theme.surface)
        .disabled(!editable)
    }
}
