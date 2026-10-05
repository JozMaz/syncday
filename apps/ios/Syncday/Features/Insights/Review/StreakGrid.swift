import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Twelve weeks of one habit, a column a week, each square as full as that day got.
struct StreakGrid: View {
    private static let weeks = 12
    private static let cell: CGFloat = 12

    @Environment(\.theme) private var theme
    let history: HabitHistory
    let today: LocalDate

    var body: some View {
        let ramp = theme.ramp(history.habit.color)
        let firstWeek = today.startOfIsoWeek.adding(days: -7 * (Self.weeks - 1))

        HStack(spacing: Spacing.xs) {
            ForEach(0..<Self.weeks, id: \.self) { week in
                VStack(spacing: Spacing.xs) {
                    ForEach(0..<7, id: \.self) { weekday in
                        let date = firstWeek.adding(days: week * 7 + weekday)
                        RoundedRectangle(cornerRadius: 3)
                            .fill(fill(date, ramp: ramp))
                            .frame(width: Self.cell, height: Self.cell)
                    }
                }
            }
        }
        .accessibilityElement()
        .accessibilityLabel(Text("Last 12 weeks"))
    }

    private func fill(_ date: LocalDate, ramp: Ramp) -> Color {
        if date > today { return .clear }
        let progress = history.progress(on: date)
        return progress > 0 ? Color(ramp.base).opacity(0.25 + progress * 0.75) : theme.surfaceSunken
    }
}
