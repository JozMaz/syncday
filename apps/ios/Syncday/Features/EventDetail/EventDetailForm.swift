import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The event, how it is going today, what it clashes with, who is coming, its
/// track record, and its note and checklist.
struct EventDetailForm: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme
    let detail: EventDetail
    let event: EventSnapshot
    let overlaps: EventOverlaps?
    let editable: Bool
    let open: (EventRoute) -> Void

    var body: some View {
        let ramp = theme.ramp(detail.color)
        TimelineView(.everyMinute) { context in
            let now = DemoToday.moment(
                Moment(date: today(in: .current, now: context.date), minute: minuteOfDay(in: .current, now: context.date))
            )
            Form {
                Section {
                    VStack(spacing: Spacing.xl) {
                        EventHero(detail: detail, now: now)
                        if let occurrence = detail.occurrence {
                            OccurrenceMarking(occurrence: occurrence, mark: detail.mark, ramp: ramp)
                        }
                    }
                }
                .bareRow()

                OverlapSection(overlaps: overlaps, open: open).id("middle")
                RsvpSection(rule: detail.rule, date: detail.date, event: event)

                Section {
                    FocusRow(detail: detail)
                }
                .themedRows()

                RuleHistorySection(history: ruleHistory(detail.rule, event.overrides, event.marks, now), ramp: ramp)

                Section {
                    SavedNoteField(value: detail.notes, editable: editable, save: saveNote)
                } header: {
                    Text(detail.scope == nil ? "Note" : "Note for this day")
                } footer: {
                    if !editable { Text("You can only view events in this group.") }
                }
                .themedRows()
                .id("end")

                LiveChecklist(
                    ruleId: detail.rule.id, scope: detail.scope, date: detail.date,
                    items: event.checklist(scope: detail.scope), editable: editable
                )
            }
            .themedForm()
            .scrollDismissesKeyboard(.interactively)
            .demoScroll()
        }
    }

    /// A day with its own details keeps its note on that day's override.
    private func saveNote(_ text: String) {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        let notes = trimmed.isEmpty ? nil : trimmed
        let ruleId = detail.rule.id
        let database = environment.database
        Task {
            if let scope = detail.scope {
                _ = try? await OverrideRepository(database).modify(ruleId, on: scope) { $0.notes = notes }
            } else {
                try? await RuleRepository(database).update(ruleId) { $0.notes = notes }
            }
        }
    }
}
