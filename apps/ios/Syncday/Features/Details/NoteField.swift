import SyncdayCore
import SyncdayUI
import SwiftUI

/// What this block is for, with formatting: headings, lists, colours and the
/// rest of what the system's formatting panel offers.
struct NoteField: View {
    @Binding var text: String
    var editable = true
    var onEditingChanged: (Bool) -> Void = { _ in }

    var body: some View {
        RichNoteEditor(
            storage: $text, editable: editable, placeholder: editable ? String(localized: "Add a note") : nil,
            onEditingChanged: onEditingChanged
        )
        .frame(minHeight: 88, alignment: .topLeading)
    }
}

/// A note written to the store once the person is done with it, rather than on
/// every keystroke: on leaving the field, or the screen.
struct SavedNoteField: View {
    @State private var focused = false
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
        NoteField(text: $draft, editable: editable) { editing in
            focused = editing
            if !editing { commit() }
        }
        .onChange(of: value) { _, next in if !focused { draft = next } }
        .onDisappear(perform: commit)
    }

    private func commit() {
        if editable, draft != value { save(draft) }
    }
}
