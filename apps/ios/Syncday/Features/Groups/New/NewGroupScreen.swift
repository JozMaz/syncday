import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Starting a group. Once it exists the screen turns into the group itself, so
/// going back lands where the person started rather than on an empty form.
struct NewGroupScreen: View {
    @Environment(Session.self) private var session
    let kind: GroupKind?

    var body: some View {
        NewGroupFlow(form: NewGroupForm(kind: kind ?? GroupKind(session.account?.accountType)))
    }
}

private struct NewGroupFlow: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var form: NewGroupForm
    @State private var created: Id?

    init(form: NewGroupForm) {
        _form = State(initialValue: form)
    }

    var body: some View {
        Group {
            if let created {
                GroupScreen(groupId: created).transition(.opacity)
            } else {
                NewGroupFormView(form: form, create: create)
            }
        }
        .sensoryFeedback(.success, trigger: created) { _, next in next != nil }
    }

    private func create() {
        Task {
            switch await form.create(environment) {
            case .created(let id): withAnimation { created = id }
            case .limitReached:
                dismiss()
                router.present(.paywall(.largeGroups))
            case .failed: break
            }
        }
    }
}

private struct NewGroupFormView: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    @Bindable var form: NewGroupForm
    let create: () -> Void

    var body: some View {
        let maxPeople = groupLimits(entitlements.plan).maxMembers
        Form {
            EdgeSection { GroupPreviewCard(kind: form.kind, name: form.trimmedName, emails: form.valid).appear() }
            GroupKindPicker(kind: form.kind, onChange: form.setKind)
            Section("Name") {
                TextField(form.kind.namePlaceholder, text: $form.name)
                    .textInputAutocapitalization(.words)
                    .submitLabel(.done)
                    .onChange(of: form.name) { _, next in if next.count > 60 { form.name = String(next.prefix(60)) } }
            }
            .themedRows()
            PolicyChoice(policy: $form.policy).id("middle")
            if form.kind == .group {
                Section {
                    Toggle("Add practice every Tue and Thu at 18:00", isOn: $form.practice)
                } footer: {
                    Text("Creates a repeating event for the whole group; edit or delete it any time.")
                }
                .themedRows()
            }
            InviteEmails(emails: $form.emails, seats: form.seats(maxPeople: maxPeople), maxPeople: maxPeople).id("end")
            if let error = form.error {
                Section { Text(error).textVariant(.caption).foregroundStyle(theme.danger) }.themedRows()
            }
            EdgeSection { createButton }
        }
        .themedForm()
        .demoScroll()
        .scrollDismissesKeyboard(.interactively)
        .navigationTitle("New group")
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Create group", systemImage: "checkmark", action: create).disabled(!form.canCreate)
            }
        }
        .animation(.snappy, value: form.kind)
        .animation(.snappy, value: form.error)
        .sensoryFeedback(trigger: form.emails.count) { old, new in new > old ? .selection : .impact(weight: .light) }
    }

    private var createButton: some View {
        let count = form.valid.count
        let tint = Color(theme.ramp(form.kind.profile.color).base)
        return FilledButton(count > 0 ? "Create and invite \(count)" : "Create group", isBusy: form.busy, tint: tint, action: create)
            .disabled(!form.canCreate)
    }
}
