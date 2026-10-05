import SyncdayCore
import SyncdayData
import WidgetKit

struct HabitItem: Hashable {
    let name: String
    let symbol: String
    let color: ColorKey
    let progress: Double
    let amount: String
    let streak: Int

    /// `fresh` draws the day before anything is logged, for the midnight entry.
    init(_ day: HabitDay, on date: LocalDate, fresh: Bool) {
        let total = fresh ? 0 : day.total
        name = day.habit.name
        symbol = day.habit.symbol
        color = day.habit.color
        progress = progressOf(day.habit, total)
        amount = String(localized: "\(formatAmount(total, day.habit.unit)) of \(formatAmount(day.habit.target, day.habit.unit))")
        streak = fresh ? currentStreak(day.habit, day.totals, date.adding(days: -1)) : day.streak
    }
}

struct HabitsEntry: TimelineEntry {
    let date: Date
    let habits: [HabitItem]
    /// Habit widgets are a Pro extra; the app records the plan where the widget can read it.
    let locked: Bool

    static let empty = HabitsEntry(date: .now, habits: [], locked: false)
}
