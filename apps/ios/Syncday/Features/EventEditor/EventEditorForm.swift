import SyncdayCore
import SyncdayData
import SyncdayUI
import GRDB
import SwiftUI

/// Creates an event, or changes one for a single day or the whole series.
struct EventEditorForm: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.dismiss) private var dismiss
    @State private var model: EventEditorModel
    @State private var activities: [Activity] = []
    @State private var settings = SettingsRepository.fallback
    @State private var day = DaySnapshot()
    @State private var creatingActivity = false
    @State private var confirmingSave = false
    @State private var confirmingDelete = false
    @State private var saves = 0
    @State private var errorMessage: String?
    /// Set when the editor sits on top of the event's own detail, which has
    /// nothing left to show once the event is gone.
    private let onDeleted: (() -> Void)?

    init(mode: EventEditorScreen.Mode, onDeleted: (() -> Void)? = nil) {
        _model = State(initialValue: EventEditorModel(mode: mode))
        self.onDeleted = onDeleted
    }

    /// A backstop: the entry points are already hidden for an event the viewer
    /// cannot change, but a deep link could still land here.
    private var editable: Bool { model.rule.map(directory.canEdit) ?? true }

    private var events: EventRepository { EventRepository(environment.database) }

    var body: some View {
        let date = model.occurrenceDate
        content
            .navigationTitle(model.isEditing ? "Edit event" : "New event")
            .navigationBarTitleDisplayMode(.inline)
            .navigationBarBackButtonHidden()
            .toolbar { toolbar }
            .confirmationDialog("Save changes", isPresented: $confirmingSave, titleVisibility: .visible) {
                Button("This day only") { save(.occurrence) }
                Button("All events") { save(.series) }
            } message: {
                Text("Apply the time and activity changes to:")
            }
            .confirmationDialog(
                model.draft.repeats ? "Delete event" : "Delete event?", isPresented: $confirmingDelete,
                titleVisibility: .visible
            ) {
                if model.draft.repeats {
                    Button("This day only", role: .destructive) { remove(.occurrence) }
                    Button("All events", role: .destructive) { remove(.series) }
                } else {
                    Button("Delete", role: .destructive) { remove(.series) }
                }
            } message: {
                if model.draft.repeats { Text("This event repeats.") }
            }
            .alert("Couldn't save", isPresented: Binding(get: { errorMessage != nil }, set: { _ in errorMessage = nil })) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(errorMessage ?? "")
            }
            .sheet(isPresented: $creatingActivity) {
                ActivityEditorScreen(activityId: nil) { model.draft.activityId = $0 }
            }
            .sensoryFeedback(.success, trigger: saves)
            .task { await model.load(events, settings: SettingsRepository(environment.database)) }
            .live($activities) { db in try ActivityRepository.active().fetchAll(db) }
            .live($settings, SettingsRepository.fetch)
            .live($day, id: date) { db in try DaySnapshot.fetch(db, on: date) }
            .onChange(of: activities, initial: true) { _, next in model.adoptDefaultActivity(next) }
            .onChange(of: directory.writable, initial: true) { _, next in model.adoptPresetGroup(next) }
    }

    @ViewBuilder
    private var content: some View {
        if model.isMissing {
            ContentUnavailableView("This event no longer exists.", systemImage: "calendar.badge.exclamationmark")
        } else if !model.isLoaded {
            ProgressView()
        } else {
            EventEditorFields(
                model: model, activities: activities, weekStart: settings.weekStart,
                conflictText: conflictText, editable: editable,
                createActivity: { creatingActivity = true },
                delete: { confirmingDelete = true }
            )
        }
    }

    @ToolbarContentBuilder
    private var toolbar: some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
            Button("Save", systemImage: "checkmark", role: .confirm) {
                if model.asksForScope { confirmingSave = true } else { save(.series) }
            }
            .disabled(!model.isLoaded || !model.draft.canSave || !editable)
        }
    }

    /// What the time being picked would clash with; past midnight is not checked.
    private var conflictText: String? {
        let draft = model.draft
        let slot = Slot(
            startMinute: draft.startMinute, endMinute: min(minutesPerDay, draft.startMinute + draft.durationMin),
            ruleId: model.ruleId
        )
        return day.conflictText(conflictsWithSlot(slot, day.segments))
    }

    private func save(_ scope: EditScope) {
        Task {
            do {
                try await model.save(events, scope: scope)
                saves += 1
                if !model.draft.reminders.isEmpty { Task { await environment.notifications.refresh(asking: true) } }
                dismiss()
            } catch {
                errorMessage = error.userMessage
            }
        }
    }

    private func remove(_ scope: EditScope) {
        Task {
            do {
                try await model.remove(events, scope: scope)
                if let onDeleted { onDeleted() } else { dismiss() }
            } catch {
                errorMessage = error.userMessage
            }
        }
    }
}
