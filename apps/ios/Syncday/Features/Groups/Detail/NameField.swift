import SyncdayCore
import SyncdayUI
import SwiftUI

/// The group's name, saved when the field is left. Only the owner can change it.
struct NameField: View {
    let name: String
    let editable: Bool
    let onCommit: (String) -> Void
    @State private var draft = ""
    @SwiftUI.FocusState private var focused: Bool

    var body: some View {
        Section("Group settings") {
            TextField("Family, Team, Flatmates…", text: $draft)
                .characterLimit(TextLimit.groupName, of: $draft)
                .textInputAutocapitalization(.words)
                .submitLabel(.done)
                .focused($focused)
                .disabled(!editable)
                .onSubmit(commit)
                .onChange(of: focused) { _, isFocused in if !isFocused { commit() } }
                .onChange(of: name, initial: true) { _, next in draft = next }
        }
        .themedRows()
    }

    private func commit() {
        let next = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        if !next.isEmpty, next != name { onCommit(next) } else { draft = name }
    }
}
