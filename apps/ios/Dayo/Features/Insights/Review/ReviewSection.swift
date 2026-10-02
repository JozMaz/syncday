import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// How much of the plan got done, and the viewer's habits over the past weeks.
struct ReviewSection: View {
    @Environment(\.theme) private var theme
    let review: PeriodReview
    let habits: [HabitHistory]
    let dayCount: Int
    let today: LocalDate

    var body: some View {
        PremiumGate(feature: .advancedInsights) {
            Section {
                CompletionCard(review: review)
                if dayCount > 1 { DayBars(days: review.days) }
            } header: {
                Text("Review")
            } footer: {
                Text("How much of what you planned got done. Mark events done on the Today tab.")
            }
            .listRowBackground(theme.surface)

            if !habits.isEmpty {
                Section("Habit history") {
                    ForEach(habits) { history in
                        HabitHistoryRow(history: history, today: today)
                    }
                }
                .listRowBackground(theme.surface)
            }
        } fallback: {
            Section {
                LockedRow(feature: .advancedInsights, label: "Review")
            }
            .listRowBackground(theme.surface)
        }
    }
}
