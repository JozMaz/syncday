import SyncdayCore
import SyncdayUI
import SwiftUI

/// A row showing the chosen icon; tapping it opens every icon in a sheet.
struct SymbolField: View {
    @Environment(\.theme) private var theme
    @State private var choosing = false
    @Binding var symbol: String
    let color: ColorKey

    var body: some View {
        let ramp = theme.ramp(color)
        DisclosureRow(label: String(localized: "Icon"), action: { choosing = true }) {
            SymbolTile(symbol, ramp: ramp, size: 32, shape: .circle)
        }
        .sensoryFeedback(.selection, trigger: symbol)
        .sheet(isPresented: $choosing) {
            SymbolSheet(value: symbol, tint: Color(ramp.base)) { symbol = $0 }
        }
    }
}
