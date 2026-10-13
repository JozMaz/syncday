import GRDB
import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The saved templates, one tap from laying them onto the day on screen.
struct TemplatesScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var library = TemplateLibrary()
    @State private var choice: DayTemplate?
    @State private var renaming: DayTemplate?
    @State private var newName = ""
    @State private var applied = false
    @State private var skippedNote: String?
    let date: LocalDate

    var body: some View {
        NavigationStack {
            Form {
                if library.templates.isEmpty {
                    TemplatesEmpty().bareRow()
                } else {
                    Section {
                        ForEach(library.templates) { template in
                            Button { choice = template } label: {
                                TemplateRow(template: template, activities: library.activities)
                            }
                            .buttonStyle(.plain)
                            .swipeActions {
                                Button("Delete", systemImage: "trash", role: .destructive) { delete(template) }
                                Button("Rename", systemImage: "pencil") {
                                    newName = template.name
                                    renaming = template
                                }
                            }
                            .accessibilityIdentifier("template-\(template.name)")
                        }
                    } footer: {
                        Text("Tap a template to add its plans to \(date.dayTitle). Swipe left to rename or delete one.")
                    }
                    .themedRows()
                }
            }
            .themedForm()
            .navigationTitle("Templates")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
            .confirmationDialog(
                Text("Add \(choice?.items.count ?? 0) plans to \(date.dayTitle)?"), isPresented: isChoosing, titleVisibility: .visible,
                presenting: choice
            ) { template in
                Button("Add plans") { apply(template) }
            } message: { _ in
                Text("They join whatever is already planned that day. Each one can be moved or deleted on its own afterwards.")
            }
            .alert("Rename template", isPresented: isRenaming, presenting: renaming) { template in
                TextField("Name", text: $newName)
                Button("Save") { rename(template) }
                Button("Cancel", role: .cancel) {}
            }
            .alert("Some plans were left out", isPresented: isNoting, presenting: skippedNote) { _ in
                Button("OK") { dismiss() }
            } message: { note in
                Text(note)
            }
        }
        .live($library, TemplateLibrary.fetch)
        .sensoryFeedback(.success, trigger: applied) { _, now in now }
    }

    private var isChoosing: Binding<Bool> {
        Binding { choice != nil } set: { if !$0 { choice = nil } }
    }

    private var isRenaming: Binding<Bool> {
        Binding { renaming != nil } set: { if !$0 { renaming = nil } }
    }

    private var isNoting: Binding<Bool> {
        Binding { skippedNote != nil } set: { if !$0 { skippedNote = nil } }
    }

    private var repository: DayTemplateRepository { DayTemplateRepository(environment.database) }

    private func apply(_ template: DayTemplate) {
        let writable = Set(directory.writable.map(\.id))
        Task {
            guard let result = try? await repository.apply(template, to: date, writableGroups: writable) else { return }
            applied = true
            if result.skipped > 0 {
                skippedNote = String(localized: "\(result.skipped) plans used an activity or group that is no longer available, so they were not added.")
            } else {
                dismiss()
            }
        }
    }

    private func rename(_ template: DayTemplate) {
        let name = String(newName.trimmingCharacters(in: .whitespacesAndNewlines).prefix(TextLimit.name))
        guard !name.isEmpty else { return }
        Task { try? await repository.rename(template.id, to: name) }
    }

    private func delete(_ template: DayTemplate) {
        Task { try? await repository.delete(template.id) }
    }
}

/// The templates with the activities they use, for their colours.
struct TemplateLibrary: Hashable, Sendable {
    var templates: [DayTemplate] = []
    var activities: [Id: Activity] = [:]

    nonisolated static func fetch(_ db: Database) throws -> TemplateLibrary {
        TemplateLibrary(
            templates: try DayTemplateRepository.active().fetchAll(db),
            activities: Dictionary(try Activity.fetchAll(db).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        )
    }
}
