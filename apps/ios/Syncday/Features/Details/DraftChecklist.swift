import SyncdayCore
import SwiftUI

/// The list while an event is being edited. Lines live in form state until Save,
/// so Cancel leaves nothing behind — and a brand new event can have a list before
/// it has an id. Ticking belongs to a day, so it happens in the detail instead.
struct DraftChecklist: View {
    @Binding var items: [ChecklistDraft]

    var body: some View {
        Section {
            ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                ChecklistRow(
                    text: item.text, done: false, indent: item.indent,
                    rename: { text in if items.indices.contains(index) { items[index].text = text } },
                    remove: { if items.indices.contains(index) { items.remove(at: index) } },
                    setIndent: index == 0 ? nil : { level in
                        guard items.indices.contains(index) else { return }
                        items[index].indent = min(max(level, 0), items[index - 1].indent + 1)
                    }
                )
            }
            ChecklistAddRow { items.append(ChecklistDraft(text: $0)) }
        } header: {
            Text("Checklist")
        } footer: {
            if items.count > 1 { Text("Swipe right on an item to make it a sub-task.") }
        }
        .themedRows()
        .animation(.smooth, value: items)
        .sensoryFeedback(.impact(weight: .light), trigger: items.count) { old, new in new < old }
    }
}
