import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Saves the plans of the day on screen, as the chosen scope shows them, as a
/// template to lay onto other days.
struct SaveTemplateScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.dismiss) private var dismiss
    @AppStorage(TodayScope.storageKey) private var storedScope = ""
    @State private var day = DaySnapshot()
    @State private var name: String
    @State private var saved = false
    @SwiftUI.FocusState private var isNameFocused: Bool
    let date: LocalDate

    init(date: LocalDate) {
        self.date = date
        _name = State(initialValue: date.weekdayName)
    }

    /// A plan begun the day before, such as last night's sleep, belongs to that day's template.
    private var plans: [DaySegment] {
        let scope = TodayScope(stored: storedScope, directory: directory)
        return day.segments.filter { scope.includes($0) && !$0.continuesFromPrevDay }
    }

    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            Form {
                Section("Name") {
                    TextField("e.g. Workday", text: $name)
                        .characterLimit(TextLimit.name, of: $name)
                        .textInputAutocapitalization(.sentences)
                        .submitLabel(.done)
                        .focused($isNameFocused)
                        .accessibilityIdentifier("template-name")
                }
                .themedRows()
                Section {
                    if plans.isEmpty {
                        Text("Nothing is planned on this day yet.").foregroundStyle(.secondary)
                    }
                    ForEach(plans.prefix(dayTemplateItemLimit)) { plan in
                        TemplatePlanRow(
                            title: plan.title ?? day.activities[plan.activityId]?.name ?? "", activity: day.activities[plan.activityId],
                            startMinute: plan.startMinute, durationMin: duration(of: plan)
                        )
                    }
                } header: {
                    Text("Plans")
                } footer: {
                    Text("Times and lengths are kept. Notes, checklists and repeats are not, so the template stays a clean outline of the day.")
                }
                .themedRows()
            }
            .themedForm()
            .navigationTitle("Save as template")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", systemImage: "checkmark", role: .confirm, action: save)
                        .disabled(trimmedName.isEmpty || plans.isEmpty)
                }
            }
        }
        .live($day, id: date) { [date] db in try DaySnapshot.fetch(db, on: date) }
        .sensoryFeedback(.success, trigger: saved) { _, now in now }
    }

    /// The whole plan, past midnight too, as the template will keep it.
    private func duration(of plan: DaySegment) -> DurationMinutes {
        guard plan.continuesToNextDay else { return plan.endMinute - plan.startMinute }
        return day.rules[plan.ruleId]?.durationMin ?? plan.endMinute - plan.startMinute
    }

    private func save() {
        let ruleIds = Set(plans.map(\.ruleId))
        Task {
            try? await DayTemplateRepository(environment.database).save(name: trimmedName, from: date, including: ruleIds)
            saved = true
            dismiss()
        }
    }
}
