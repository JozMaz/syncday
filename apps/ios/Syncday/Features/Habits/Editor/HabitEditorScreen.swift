import SyncdayCore
import SyncdayData
import GRDB
import SwiftUI

/// Sets up a new goal or changes one. Saving a goal the plan does not cover
/// explains itself on the paywall instead, keeping what was typed.
struct HabitEditorScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.dismiss) private var dismiss
    @State private var form: HabitForm
    @State private var settings = SettingsRepository.fallback
    @State private var showingPaywall = false
    @State private var confirmingDelete = false
    @State private var saved = false
    @State private var personalCount = 0

    init(habitId: Id?, groupId: Id? = nil) {
        _form = State(initialValue: HabitForm(habitId: habitId, groupId: groupId))
    }

    var body: some View {
        NavigationStack {
            Form {
                if form.isNew {
                    Section("Start from") {
                        HabitPresetPicker(selected: form.draft.name) { form.draft = $0 }
                    }
                }
                Section("Name") {
                    TextField("e.g. Water", text: $form.draft.name)
                        .submitLabel(.done)
                        .characterLimit(TextLimit.name, of: $form.draft.name)
                }
                .themedRows()
                HabitAudienceField(audience: $form.audience)
                HabitGoalFields(draft: $form.draft)
                if form.draft.unit == .steps, form.draft.kind == .counter {
                    HealthStepsField(footer: "Steps come from the Health app on this iPhone and update on their own. If they stay at 0, open Health, tap your picture, then Apps → Syncday, and allow Steps. People you share this goal with see your total.")
                }
                HabitDaysField(byWeekday: $form.draft.byWeekday, weekStart: settings.weekStart).id("middle")
                HabitReminderFields(draft: $form.draft)
                HabitLookFields(draft: $form.draft).id("end")
                if !form.isNew {
                    Section {
                        Button("Delete habit", role: .destructive) { confirmingDelete = true }
                    }
                    .themedRows()
                }
            }
            .themedForm()
            .scrollDismissesKeyboard(.interactively)
            .demoScroll()
            .animation(.smooth, value: form.draft.kind)
            .navigationTitle(form.isNew ? "New habit" : "Edit habit")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbar }
            .confirmationDialog("Delete this habit?", isPresented: $confirmingDelete, titleVisibility: .visible) {
                Button("Delete habit", role: .destructive, action: delete)
            }
        }
        .task { await form.load(environment.database) }
        .live($settings, SettingsRepository.fetch)
        .live($personalCount) { db in
            try HabitRepository.active().filter(Column("groupId") == nil && Column("isArchived") == false).fetchCount(db)
        }
        .sheet(isPresented: $showingPaywall) { PaywallScreen(feature: .habits) }
        .sensoryFeedback(.success, trigger: saved) { _, now in now }
    }

    @ToolbarContentBuilder
    private var toolbar: some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
            Button("Save", systemImage: "checkmark", role: .confirm, action: save)
                .disabled(!form.draft.isComplete)
        }
    }

    private func save() {
        guard entitlements.canSaveHabit(for: form.audience, directory, isNew: form.isNew, personalCount: personalCount) else {
            showingPaywall = true
            return
        }
        Task {
            try? await form.save(environment.database)
            saved = true
            if form.draft.remindEveryMin != nil { Task { await environment.notifications.refresh(asking: true) } }
            dismiss()
        }
    }

    private func delete() {
        Task {
            try? await form.delete(environment.database)
            dismiss()
        }
    }
}
