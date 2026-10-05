import SyncdayCore
import SwiftUI

/// The list while an event is being edited. Lines live in form state until Save,
/// so Cancel leaves nothing behind — and a brand new event can have a list before
/// it has an id. Ticking belongs to a day, so it happens in the detail instead.
struct DraftChecklist: View {
    @Binding var items: [ChecklistDraft]

    var body: some View {
        Section("Checklist") {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                ChecklistRow(
                    text: item.text, done: false,
                    rename: { text in if items.indices.contains(index) { items[index].text = text } },
                    remove: { if items.indices.contains(index) { items.remove(at: index) } }
                )
            }
            ChecklistAddRow { items.append(ChecklistDraft(text: $0)) }
        }
        .themedRows()
        .animation(.smooth, value: items)
        .sensoryFeedback(.impact(weight: .light), trigger: items.count) { old, new in new < old }
    }
}
