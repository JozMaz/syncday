import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Creates an activity, or edits one. A shared activity the viewer may only
/// read opens read-only.
struct ActivityEditorScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.dismiss) private var dismiss
    /// Starts as the activity asked for; "Open {name}" moves it to the duplicate.
    @State private var editingId: Id?
    @State private var activities: [Activity] = []
    @State private var form = ActivityForm()
    @State private var loadedId: Id?
    @State private var saving = false
    @State private var deleting: Activity?
    @State private var failure: String?
    private let onCreated: ((Id) -> Void)?

    /// `onCreated` hears the id of an activity created here, so a screen that
    /// opened the editor mid-task can pick it straight away.
    init(activityId: Id?, onCreated: ((Id) -> Void)? = nil) {
        _editingId = State(initialValue: activityId)
        self.onCreated = onCreated
    }

    private var activity: Activity? { editingId.flatMap { id in activities.first { $0.id == id } } }
    private var editable: Bool { activity.map(directory.canEdit) ?? true }
    private var duplicate: Activity? {
        findActivityNamed(activities, form.name, groupId: activity?.groupId, except: activity?.id)
    }
    private var canSave: Bool {
        !form.trimmedName.isEmpty && duplicate == nil && !saving && (editingId == nil || loadedId != nil)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                } header: {
                    ActivityPreview(symbol: form.symbol, color: form.color).textCase(nil)
                }
                .listSectionSpacing(0)
                if let activity, let groupId = activity.groupId {
                    ActivityGroupSection(groupId: groupId, authorId: activity.authorId)
                }
                ActivityNameSection(
                    name: $form.name, isNew: editingId == nil, activity: activity, duplicate: duplicate, editable: editable
                ) { editingId = $0.id }
                ActivityLookSection(form: $form, editable: editable)
                if let activity, editable {
                    Section {
                        Button("Delete activity", role: .destructive) { deleting = activity }
                    }
                    .themedRows()
                }
            }
            .themedForm()
            .scrollDismissesKeyboard(.interactively)
            .navigationTitle(editingId == nil ? "New activity" : "Activity")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { toolbar }
        }
        .live($activities) { try ActivityRepository.library($0) }
        .onChange(of: activity, initial: true) { _, next in load(next) }
        .confirmsActivityDeletion($deleting)
        .alert("Couldn't save", isPresented: showsFailure) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(failure ?? "")
        }
    }

    @ToolbarContentBuilder
    private var toolbar: some ToolbarContent {
        ToolbarItem(placement: .cancellationAction) {
            Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() }
        }
        if editable {
            ToolbarItem(placement: .confirmationAction) {
                Button("Save", systemImage: "checkmark", role: .confirm, action: save).disabled(!canSave)
            }
        }
    }

    private var showsFailure: Binding<Bool> {
        Binding(get: { failure != nil }, set: { if !$0 { failure = nil } })
    }

    /// Fills the form once per activity, so live updates (the picker toggle,
    /// a sync) never overwrite what is being typed. An activity that vanishes
    /// after loading was deleted, here or elsewhere, and takes the editor with it.
    private func load(_ next: Activity?) {
        guard let next else {
            if loadedId != nil, loadedId == editingId { dismiss() }
            return
        }
        guard next.id != loadedId else { return }
        form = ActivityForm(next)
        loadedId = next.id
    }

    private func save() {
        let repository = ActivityRepository(environment.database)
        let (id, draft) = (activity?.id, form.draft)
        saving = true
        Task {
            defer { saving = false }
            do {
                if let id {
                    try await repository.update(id) { activity in
                        activity.name = draft.name
                        activity.symbol = draft.symbol
                        activity.color = draft.color
                    }
                } else {
                    let created = try await repository.create(draft)
                    onCreated?(created.id)
                }
                dismiss()
            } catch {
                failure = error.userMessage
            }
        }
    }
}
