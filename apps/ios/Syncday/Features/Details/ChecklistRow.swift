import SyncdayCore
import SyncdayUI
import SwiftUI

/// One line, shared by the editor's draft list and the detail's live list, so a
/// tick box or a strike-through is styled in exactly one place. Swiping it
/// right moves it in under the line above, as in Reminders, or back out.
struct ChecklistRow: View {
    static let indentWidth: CGFloat = 28

    @Environment(\.theme) private var theme
    @SwiftUI.FocusState private var focused: Bool
    @State private var draft: String
    let text: String
    let done: Bool
    var toggle: (() -> Void)?
    let rename: (String) -> Void
    let remove: () -> Void
    var editable = true
    let indent: Int
    /// Nil where a line cannot move in, such as the first of a list.
    var setIndent: ((Int) -> Void)?

    init(
        text: String, done: Bool, indent: Int = 0, toggle: (() -> Void)? = nil, rename: @escaping (String) -> Void,
        remove: @escaping () -> Void, setIndent: ((Int) -> Void)? = nil, editable: Bool = true
    ) {
        self.text = text
        self.done = done
        self.indent = indent
        self.toggle = toggle
        self.rename = rename
        self.remove = remove
        self.setIndent = setIndent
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
        .padding(.leading, CGFloat(indent) * Self.indentWidth)
        .animation(.smooth, value: done)
        .animation(.smooth, value: indent)
        .onChange(of: text) { _, next in draft = next }
        .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
        .swipeActions(edge: .trailing) {
            if editable { Button("Delete", systemImage: "trash", role: .destructive, action: remove) }
        }
        .swipeActions(edge: .leading) {
            if editable, let setIndent {
                if indent > 0 {
                    Button("Move out", systemImage: "decrease.indent") { setIndent(indent - 1) }.tint(.gray)
                }
                if indent < ChecklistItem.maxIndent {
                    Button("Make sub-task", systemImage: "increase.indent") { setIndent(indent + 1) }.tint(theme.accent)
                }
            }
        }
        .sensoryFeedback(.selection, trigger: indent)
    }

    /// An emptied line goes away rather than staying as a blank box.
    private func commit() {
        let trimmed = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed != text else { return }
        if trimmed.isEmpty { remove() } else { rename(trimmed) }
    }
}
