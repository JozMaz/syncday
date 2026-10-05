import SyncdayUI
import SwiftUI

/// Every icon on offer, shelf by shelf, seven to a row. A ring marks the
/// choice; the tile itself stays put.
struct SymbolPicker: View {
    private static let columns = Array(repeating: GridItem(.flexible(), spacing: Spacing.sm), count: 7)

    let groups: [SymbolGroup]
    let value: String
    let tint: Color
    let pick: (String) -> Void

    var body: some View {
        LazyVStack(alignment: .leading, spacing: Spacing.lg) {
            ForEach(groups, id: \.title) { group in
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    SectionLabel(LocalizedStringKey(group.title))
                    LazyVGrid(columns: Self.columns, spacing: Spacing.sm) {
                        ForEach(group.symbols, id: \.self) { symbol in
                            SymbolChoice(symbol: symbol, selected: symbol == value, tint: tint) { pick(symbol) }
                        }
                    }
                }
            }
        }
    }
}

private struct SymbolChoice: View {
    private static let ringWidth: CGFloat = 2
    private static let ringGap: CGFloat = 3

    @Environment(\.theme) private var theme
    let symbol: String
    let selected: Bool
    let tint: Color
    let pick: () -> Void

    var body: some View {
        Button(action: pick) {
            RoundedRectangle(cornerRadius: Radius.md, style: .continuous)
                .fill(theme.surfaceSunken)
                .overlay {
                    Image(systemName: symbol)
                        .font(.title3)
                        .foregroundStyle(selected ? tint : theme.textSecondary)
                }
                .padding(Self.ringWidth + Self.ringGap)
                .overlay {
                    RoundedRectangle(cornerRadius: Radius.md + Self.ringGap, style: .continuous)
                        .strokeBorder(selected ? tint : .clear, lineWidth: Self.ringWidth)
                }
                .aspectRatio(1, contentMode: .fit)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(symbol.replacingOccurrences(of: ".", with: " "))
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
