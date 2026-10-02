import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// One habit: its name, the streak it is on, and twelve weeks of history.
struct HabitHistoryRow: View {
    @Environment(\.theme) private var theme
    let history: HabitHistory
    let today: LocalDate

    var body: some View {
        let habit = history.habit
        let flame = theme.ramp(.orange).base

        VStack(alignment: .leading, spacing: Spacing.sm) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: habit.symbol)
                    .font(.system(size: 14))
                    .foregroundStyle(Color(theme.ramp(habit.color).text))
                Text(habit.name).textVariant(.headline).foregroundStyle(theme.text).lineLimit(1)
                Spacer(minLength: 0)
                if history.streak > 0 {
                    HStack(spacing: Spacing.xs) {
                        Image(systemName: "flame.fill").font(.system(size: 12)).symbolEffect(.bounce, value: history.streak)
                        Text("\(history.streak)").textVariant(.caption).contentTransition(.numericText())
                    }
                    .foregroundStyle(Color(flame))
                    .accessibilityElement(children: .combine)
                    .accessibilityLabel(Text("\(history.streak) day streak"))
                }
            }
            StreakGrid(history: history, today: today)
        }
        .padding(.vertical, Spacing.sm)
    }
}
