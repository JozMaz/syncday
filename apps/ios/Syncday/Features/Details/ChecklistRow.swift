import SyncdayCore
import SyncdayUI
import SwiftUI

/// One line, shared by the editor's draft list and the detail's live list, so a
/// tick box or a strike-through is styled in exactly one place.
struct ChecklistRow: View {
    @Environment(\.theme) private var theme
    @SwiftUI.FocusState private var focused: Bool
    @State private var draft: String
    let text: String
    let done: Bool
    var toggle: (() -> Void)?
    let rename: (String) -> Void
    let remove: () -> Void
    var editable = true

    init(
        text: String, done: Bool, toggle: (() -> Void)? = nil, rename: @escaping (String) -> Void,
        remove: @escaping () -> Void, editable: Bool = true
    ) {
        self.text = text
        self.done = done
        self.toggle = toggle
        self.rename = rename
        self.remove = remove
        self.editable = editable
        _draft = State(initialValue: text)
    }

    var body: some View {
        HStack(spacing: Spacing.md) {
            CheckCircle(done: done, toggle: toggle)
            TextField("Item", text: $draft)
                .textVariant(.body)
                .strikethrough(done)
                .foregroundStyle(done ? theme.textTertiary : theme.text)
                .focused($focused)
                .submitLabel(.done)
                .onSubmit(commit)
                .disabled(!editable)
                .characterLimit(TextLimit.checklistText, of: $draft)
            if editable {
                Button("Remove", systemImage: "xmark", action: remove)
                    .labelStyle(.iconOnly)
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(theme.textTertiary)
                    .buttonStyle(.plain)
            }
        }
        .animation(.smooth, value: done)
        .onChange(of: text) { _, next in draft = next }
        .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
        .swipeActions(edge: .trailing) {
            if editable { Button("Delete", systemImage: "trash", role: .destructive, action: remove) }
        }
    }

    /// An emptied line goes away rather than staying as a blank box.
    private func commit() {
        let trimmed = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed != text else { return }
        if trimmed.isEmpty { remove() } else { rename(trimmed) }
    }
}
