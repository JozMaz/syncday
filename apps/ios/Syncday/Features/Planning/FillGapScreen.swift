import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// What usually fits a free stretch, one tap from being planned.
struct FillGapScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Router.self) private var router
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var result = GapSuggestions()
    @State private var picked: GapSuggestion?
    let seed: FillGapSeed

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: Spacing.lg) {
                    Text("You are free \(formatRange(seed.startMinute, seed.endMinute)). Here is what usually fits.")
                        .textVariant(.callout)
                        .foregroundStyle(theme.textSecondary)
                    suggestions
                    SomethingElseRow(action: somethingElse)
                }
                .padding(.horizontal, Spacing.gutter)
                .padding(.vertical, Spacing.lg)
            }
            .background(theme.bg)
            .navigationTitle("Fill the gap")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
        .sensoryFeedback(.impact(weight: .medium), trigger: picked)
        .live($result) { [seed] db in
            try GapSuggestions.fetch(db, on: seed.date, gap: Gap(startMinute: seed.startMinute, endMinute: seed.endMinute))
        }
    }

    private var suggestions: some View {
        VStack(spacing: Spacing.sm) {
            ForEach(Array(result.suggestions.enumerated()), id: \.element.activityId) { index, suggestion in
                if let activity = result.activities[suggestion.activityId] {
                    SuggestionCard(suggestion: suggestion, activity: activity) { pick(suggestion) }
                        .appear(index: index, stagger: 0.05)
                        .disabled(picked != nil)
                }
            }
        }
    }

    private func pick(_ suggestion: GapSuggestion) {
        picked = suggestion
        let draft = RuleDraft(
            activityId: suggestion.activityId, startMinute: suggestion.startMinute, durationMin: suggestion.durationMin,
            startDate: seed.date, groupId: seed.groupId
        )
        let rules = RuleRepository(environment.database)
        Task {
            do {
                try await rules.create(draft)
                dismiss()
            } catch {
                picked = nil
            }
        }
    }

    private func somethingElse() {
        router.present(.newEvent(NewEventSeed(date: seed.date, startMinute: seed.startMinute, groupId: seed.groupId)))
    }
}
