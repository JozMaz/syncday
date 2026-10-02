import DayoCore
import DayoUI
import SwiftUI

/// A Form row showing the chosen icon; tapping it opens every icon in a sheet.
struct SymbolField: View {
    @Environment(\.theme) private var theme
    @State private var picking = false
    @Binding var symbol: String
    let color: ColorKey

    var body: some View {
        let ramp = theme.ramp(color)
        Button { picking = true } label: {
            LabeledContent("Icon") {
                HStack(spacing: Spacing.sm) {
                    Image(systemName: symbol)
                        .font(.system(size: 16))
                        .foregroundStyle(Color(ramp.text))
                        .frame(width: 32, height: 32)
                        .background(Color(ramp.soft), in: .circle)
                        .contentTransition(.symbolEffect(.replace))
                    Image(systemName: "chevron.right")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(theme.textTertiary)
                }
            }
        }
        .foregroundStyle(theme.text)
        .sheet(isPresented: $picking) {
            SymbolSheet(symbol: $symbol, tint: Color(ramp.base))
        }
    }
}
