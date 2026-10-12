import SyncdayCore
import SyncdayUI
import SwiftUI

/// The last line of a checklist: type and press return to add, and the field
/// stays ready for the next one, as in Reminders. Return on an empty field, or
/// Done above the keyboard, finishes.
struct ChecklistAddRow: View {
    @Environment(\.theme) private var theme
    @SwiftUI.FocusState private var focused: Bool
    @State private var draft = ""
    let add: (String) -> Void

    var body: some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: "plus.circle")
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(theme.accent)
                .frame(minWidth: 30, minHeight: 30)
            TextField("Add item", text: $draft)
                .textVariant(.body)
                .characterLimit(TextLimit.checklistText, of: $draft)
                .focused($focused)
                .submitLabel(.next)
                .onSubmit {
                    let added = commit()
                    focused = added
                }
        }
        .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
        .toolbar {
            if focused {
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("Done", systemImage: "checkmark") { focused = false }
                }
            }
        }
    }

    @discardableResult
    private func commit() -> Bool {
        let trimmed = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return false }
        add(trimmed)
        draft = ""
        return true
    }
}
