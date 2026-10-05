import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The editor's sections, in the order the old app laid them out: the card as
/// it will look, where it lives, what it is, when, how often, and its details.
struct EventEditorFields: View {
    @Environment(Directory.self) private var directory
    @Bindable var model: EventEditorModel
    let activities: [Activity]
    let weekStart: Weekday
    let conflictText: String?
    let editable: Bool
    let createActivity: () -> Void
    let delete: () -> Void

    var body: some View {
        let draft = model.draft
        Form {
            // A header rather than a row: rows are clipped to the section's
            // rounded corners, which cut into the time rail and the card.
            Section {
            } header: {
                EditorPreview(draft: draft, activity: activities.first { $0.id == draft.activityId })
                    .textCase(nil)
                    .padding(.vertical, Spacing.sm)
            }
            .listSectionSpacing(0)

            SharedWithField(groupId: draft.groupId, select: model.setGroup)
            if let groupId = draft.groupId {
                AssigneeField(groupId: groupId, assigneeId: $model.draft.assigneeId)
            }

            Section("Activity") {
                ActivityGrid(
                    selection: $model.draft.activityId, choices: activityChoices(activities, groupId: draft.groupId),
                    create: createActivity
                )
            }
            .themedRows()

            Section {
                PriorityField(priority: $model.draft.priority)
            } footer: {
                Text("High-priority events stand out on your day.")
            }
            .themedRows()

            WhenSection(draft: $model.draft, conflictText: conflictText).id("middle")
            RepeatField(choice: $model.draft.repeatChoice, startDate: draft.startDate, weekStart: weekStart)
            ReminderField(reminders: $model.draft.reminders).id("end")
            DetailsFields(details: $model.details, freq: draft.freq, date: model.occurrenceDate)

            if model.isEditing, editable {
                Section {
                    Button("Delete event", role: .destructive, action: delete)
                }
                .themedRows()
            }
        }
        .themedForm()
        .scrollDismissesKeyboard(.interactively)
        .demoScroll()
        .animation(.smooth, value: draft.groupId)
        .animation(.smooth, value: draft.freq)
    }
}
