import DayoUI
import SwiftUI

/// Every icon in one searchable sheet; picking one closes it.
struct SymbolSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var query = ""
    @Binding var symbol: String
    let tint: Color

    var body: some View {
        let groups = SymbolCatalogue.filtered(by: query)
        NavigationStack {
            ScrollView {
                if groups.isEmpty {
                    Text("No icons match that.")
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                        .padding(.top, Spacing.xxl)
                } else {
                    LazyVStack(alignment: .leading, spacing: Spacing.lg) {
                        ForEach(groups, id: \.title) { group in
                            VStack(alignment: .leading, spacing: Spacing.sm) {
                                SectionLabel(LocalizedStringKey(group.title))
                                grid(group.symbols)
                            }
                        }
                    }
                    .padding(.horizontal, Spacing.gutter)
                    .padding(.bottom, Spacing.xl)
                }
            }
            .scrollDismissesKeyboard(.interactively)
            .background(theme.bg)
            .navigationTitle("Icon")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search icons")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark", role: .close) { dismiss() }
                }
            }
        }
        .sensoryFeedback(.selection, trigger: symbol)
    }

    private func grid(_ symbols: [String]) -> some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: Spacing.sm), count: 7), spacing: Spacing.sm) {
            ForEach(symbols, id: \.self) { name in
                Button {
                    symbol = name
                    dismiss()
                } label: {
                    tile(name, selected: name == symbol)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(name.replacingOccurrences(of: ".", with: " "))
                .accessibilityAddTraits(name == symbol ? .isSelected : [])
            }
        }
    }

    /// The ring marks the choice; the fill stays put, the same as the activity grid.
    private func tile(_ name: String, selected: Bool) -> some View {
        Image(systemName: name)
            .font(.system(size: 18))
            .foregroundStyle(selected ? tint : theme.text)
            .frame(maxWidth: .infinity)
            .aspectRatio(1, contentMode: .fit)
            .background(theme.surfaceSunken, in: .rect(cornerRadius: Radius.sm))
            .padding(3)
            .overlay {
                RoundedRectangle(cornerRadius: Radius.sm + 3).strokeBorder(selected ? tint : .clear, lineWidth: 2)
            }
    }
}
