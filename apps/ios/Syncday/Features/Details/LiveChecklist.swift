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
            ForEach(items) { item in
                let done = item.isDone(on: date)
                ChecklistRow(
                    text: item.text, done: done,
                    toggle: editable ? { write { try await checklist.setDone(item.id, on: done ? nil : date) } } : nil,
                    rename: { text in write { try await checklist.rename(item.id, to: text) } },
                    remove: { write { try await checklist.remove(item.id) } },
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
                Text("\(progress.done) of \(progress.total) done").contentTransition(.numericText())
            }
        }
        .themedRows()
        .animation(.smooth, value: items)
        .sensoryFeedback(.impact(weight: .light), trigger: items.count) { old, new in new < old }
    }

    private func write(_ change: @escaping @Sendable () async throws -> Void) {
        Task { try? await change() }
    }
}
