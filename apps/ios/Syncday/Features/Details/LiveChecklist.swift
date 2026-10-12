import SyncdayCore
import SyncdayData
import SwiftUI

/// The list on the event's detail, written straight to the store. A tick is
/// recorded against the day being looked at, so a series' list starts fresh on
/// each repeat.
struct LiveChecklist: View {
    @Environment(AppEnvironment.self) private var environment
    let ruleId: Id
    /// Nil when the series shares one list, a date when this day has its own.
    let scope: LocalDate?
    let date: LocalDate
    let items: [ChecklistItem]
    let editable: Bool

    private var checklist: ChecklistRepository { ChecklistRepository(environment.database) }

    var body: some View {
        let progress = checklistProgress(items, on: date)
        Section {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                let done = item.isDone(on: date)
                ChecklistRow(
                    text: item.text, done: done, indent: item.level,
                    toggle: editable ? { toggle(item, done: done) } : nil,
                    rename: { text in write { try await checklist.rename(item.id, to: text) } },
                    remove: { write { try await checklist.remove(item.id) } },
                    setIndent: index == 0 ? nil : { level in
                        write { try await checklist.setIndent(item.id, to: min(level, items[index - 1].level + 1)) }
                    },
                    editable: editable
                )
            }
            if editable {
                ChecklistAddRow { text in
                    write { try await checklist.add(ruleId, scope: scope, text: text, existing: items) }
                }
            }
        } header: {
            Text("Checklist")
        } footer: {
            if progress.total > 0 {
                Text(footer(progress)).contentTransition(.numericText())
            }
        }
        .themedRows()
        .animation(.smooth, value: items)
        .sensoryFeedback(.impact(weight: .light), trigger: items.count) { old, new in new < old }
    }

    /// A line goes with its sub-tasks, ticked or unticked together.
    private func toggle(_ item: ChecklistItem, done: Bool) {
        let ids = checklistBranch(of: item, in: items).map(\.id)
        write { try await checklist.setDone(ids, on: done ? nil : date) }
    }

    private func footer(_ progress: ChecklistProgress) -> String {
        let count = String(localized: "\(progress.done) of \(progress.total) done")
        guard editable, items.count > 1 else { return count }
        return count + " · " + String(localized: "Swipe right on an item to make it a sub-task.")
    }

    private func write(_ change: @escaping @Sendable () async throws -> Void) {
        Task { try? await change() }
    }
}
