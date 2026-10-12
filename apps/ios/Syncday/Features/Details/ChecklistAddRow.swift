import SyncdayCore
import SyncdayUI
import SwiftUI

/// The last line of a checklist: type and press return to add, and the field
/// stays ready for the next one, as in Reminders. Return on an empty field, or
/// Done at the end of the row, finishes.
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
            if focused {
                Button("Done") { focused = false }
                    .font(.body.weight(.semibold))
                    .foregroundStyle(theme.accent)
                    .buttonStyle(.plain)
                    .accessibilityLabel("Done adding items")
                    .transition(.opacity.combined(with: .scale(scale: 0.9)))
            }
        }
        .animation(.snappy, value: focused)
        .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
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
