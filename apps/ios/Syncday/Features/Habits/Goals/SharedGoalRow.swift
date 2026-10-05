import SyncdayCore
import SyncdayUI
import SwiftUI

/// A shared goal's name and target over a ring for everyone it is for.
struct SharedGoalRow: View {
    @Environment(\.theme) private var theme
    let goal: SharedGoal

    var body: some View {
        let habit = goal.habit
        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: habit.symbol)
                    .font(.system(size: 14))
                    .foregroundStyle(Color(theme.ramp(habit.color).text))
                Text(habit.name)
                    .textVariant(.headline)
                    .foregroundStyle(theme.text)
                    .lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                Text(formatAmount(habit.target, habit.unit))
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
            }
            ScrollView(.horizontal) {
                HStack(alignment: .top, spacing: Spacing.sm) {
                    ForEach(goal.people, id: \.userId) { person in
                        MemberRing(habit: habit, person: person)
                    }
                }
            }
            .scrollIndicators(.hidden)
        }
    }
}
