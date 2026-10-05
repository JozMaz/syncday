import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// The editor's state from opening to Save. Nothing reaches the store before
/// then, so Cancel really cancels.
@Observable
final class EventEditorModel {
    let mode: EventEditorScreen.Mode
    var draft: EventDraft
    var details = EventDetailsDraft()
    /// The stored event, once loaded; nil while creating one.
    private(set) var rule: ScheduleRule?
    private(set) var isLoaded = false
    private(set) var isMissing = false
    private var loadedDetails = EventDetailsDraft()
    private var presetGroupApplied = false

    init(mode: EventEditorScreen.Mode) {
        self.mode = mode
        switch mode {
        case .new(let seed):
            draft = EventDraft(activityId: "", startMinute: seed.startMinute ?? 540, startDate: seed.date)
        case .edit(_, let date):
            draft = EventDraft(activityId: "", startDate: date)
        }
    }

    var ruleId: Id? {
        if case .edit(let ruleId, _) = mode { return ruleId }
        return nil
    }

    var isEditing: Bool { ruleId != nil }

    /// The day being edited: what "this day only" and a day's note refer to.
    var occurrenceDate: LocalDate {
        if case .edit(_, let date) = mode { return date }
        return draft.startDate
    }

    /// Only a repeating event asks whether a change is for one day or all of them.
    var asksForScope: Bool { isEditing && draft.repeats }

    /// Runs once: coming back to the form must never replace what was typed.
    func load(_ events: EventRepository, settings: SettingsRepository) async {
        guard !isLoaded else { return }
        defer { isLoaded = true }
        switch mode {
        case .new:
            draft.reminders = (try? await settings.current())?.defaultReminders ?? []
        case .edit(let ruleId, let date):
            guard let edit = try? await events.load(ruleId, on: date) else {
                isMissing = true
                return
            }
            rule = edit.rule
            draft = edit.draft
            details = edit.details
            loadedDetails = edit.details
        }
    }

    /// Activities arrive from a live query, so the first one lands after the
    /// form opens and fills the selection only if it is still empty.
    func adoptDefaultActivity(_ activities: [Activity]) {
        guard !isEditing, draft.activityId.isEmpty, let first = personalActivityChoices(activities).first else { return }
        draft.activityId = first.id
    }

    /// A new event opened from a group's view starts in that group, provided the
    /// viewer may add events there.
    func adoptPresetGroup(_ writable: [GroupSummary]) {
        guard case .new(let seed) = mode, !presetGroupApplied, let groupId = seed.groupId,
              writable.contains(where: { $0.id == groupId }) else { return }
        presetGroupApplied = true
        draft.groupId = groupId
    }

    /// Moving between groups clears who the event is for: that person may not be in the new one.
    func setGroup(_ groupId: Id?) {
        draft.groupId = groupId
        draft.assigneeId = nil
    }

    func save(_ events: EventRepository, scope: EditScope) async throws {
        switch mode {
        case .new:
            try await events.create(draft, details: details)
        case .edit(let ruleId, let date):
            try await events.save(ruleId, on: date, draft, details: details, loaded: loadedDetails, scope: scope)
        }
    }

    func remove(_ events: EventRepository, scope: EditScope) async throws {
        guard case .edit(let ruleId, let date) = mode else { return }
        try await events.remove(ruleId, on: date, scope: scope)
    }
}
