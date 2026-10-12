import SyncdayCore
import SyncdayUI
import SwiftUI

/// A plain multiline field, not a rich editor: somewhere to jot what this block
/// is actually for.
struct NoteField: View {
    @Binding var text: String
    var editable = true

    var body: some View {
        TextField(editable ? "What is this for?" : "", text: $text, axis: .vertical)
            .textVariant(.body)
            .lineLimit(5...)
            .disabled(!editable)
            .characterLimit(TextLimit.notes, of: $text)
    }
}

/// A note written to the store once the person is done with it, rather than on
/// every keystroke: on leaving the field, or the screen.
struct SavedNoteField: View {
    @SwiftUI.FocusState private var focused: Bool
    @State private var draft: String
    let value: String
    let editable: Bool
    let save: (String) -> Void

    init(value: String, editable: Bool, save: @escaping (String) -> Void) {
        self.value = value
        self.editable = editable
        self.save = save
        _draft = State(initialValue: value)
    }

    var body: some View {
        NoteField(text: $draft, editable: editable)
            .focused($focused)
            .onChange(of: value) { _, next in if !focused { draft = next } }
            .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
            .onDisappear(perform: commit)
    }

    private func commit() {
        if editable, draft != value { save(draft) }
    }
}
