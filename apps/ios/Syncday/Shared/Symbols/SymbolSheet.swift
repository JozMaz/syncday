import SyncdayUI
import SwiftUI

/// Every icon in one sheet, searchable; picking one closes it.
struct SymbolSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var query = ""
    let value: String
    let tint: Color
    let pick: (String) -> Void

    var body: some View {
        let groups = SymbolCatalogue.filter(SymbolCatalogue.groups, query: query)
        NavigationStack {
            ScrollView {
                if groups.isEmpty {
                    Text("No icons match that.")
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                        .frame(maxWidth: .infinity)
                        .padding(.top, Spacing.xxl)
                } else {
                    SymbolPicker(groups: groups, value: value, tint: tint) { symbol in
                        pick(symbol)
                        dismiss()
                    }
                    .padding(.horizontal, Spacing.gutter)
                    .padding(.bottom, Spacing.xl)
                }
            }
            .scrollDismissesKeyboard(.immediately)
            .background(theme.bg)
            .navigationTitle("Icon")
            .navigationBarTitleDisplayMode(.inline)
            .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search icons")
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
        }
    }
}
