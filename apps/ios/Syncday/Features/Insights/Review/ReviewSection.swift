import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// How much of the plan got done, and the viewer's habits over the past
/// weeks, each on a card of its own.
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
            } header: {
                Text("Review")
            } footer: {
                if dayCount == 1 { footer }
            }
            .listSectionSpacing(dayCount > 1 ? .custom(Spacing.sm) : .default)
            .listRowBackground(theme.surface)

            if dayCount > 1 {
                Section {
                    DayBars(days: review.days)
                } footer: {
                    footer
                }
                .listRowBackground(theme.surface)
            }

            ForEach(habits) { history in
                Section {
                    HabitHistoryRow(history: history, today: today)
                } header: {
                    if history.id == habits.first?.id { Text("Habit history") }
                }
                .listSectionSpacing(history.id == habits.last?.id ? .default : .custom(Spacing.sm))
                .listRowBackground(theme.surface)
            }
        } fallback: {
            Section {
                LockedRow(feature: .advancedInsights, label: "Review")
            }
            .listRowBackground(theme.surface)
        }
    }

    private var footer: some View {
        Text("How much of what you planned got done. Mark events done on the Today tab.")
    }
}
