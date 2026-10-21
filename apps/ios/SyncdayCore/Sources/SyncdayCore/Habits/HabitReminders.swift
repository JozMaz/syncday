import Foundation

public struct HabitReminderInput: Sendable {
    public var habits: [Habit]
    public var logs: [HabitLog]
    public var now: Date
    public var timeZone: TimeZone
    public var quietHours: QuietHours
    /// How far ahead to plan; the background refresh rolls it forward.
    public var horizonHours: Int?

    public init(
        habits: [Habit], logs: [HabitLog], now: Date, timeZone: TimeZone,
        quietHours: QuietHours, horizonHours: Int? = nil
    ) {
        self.habits = habits
        self.logs = logs
        self.now = now
        self.timeZone = timeZone
        self.quietHours = quietHours
        self.horizonHours = horizonHours
    }
}

private let defaultHorizonHours = 36

/// Which action buttons a reminder carries; the app registers one per id.
public func habitCategoryId(kind: HabitKind, step: Int, unit: HabitUnit) -> String {
    kind == .check ? "habit.check" : "habit.log.\(step).\(unit.rawValue)"
}

public func habitCategoryId(_ habit: Habit) -> String {
    habitCategoryId(kind: habit.kind, step: habit.step, unit: habit.unit)
}

private func reminderText(_ habit: Habit, _ total: Int?) -> (title: String, body: String) {
    if habit.kind == .check {
        return (habit.name, String(localized: "Not done yet today.", comment: "Reminder for a yes/no habit"))
    }
    let title = habit.kind == .water ? String(localized: "Time for some water", comment: "Water reminder title") : habit.name
    let goal = formatAmount(habit.target, habit.unit)
    let body = total.map {
        String(localized: "\(formatAmount($0, habit.unit)) of \(goal) so far.", comment: "Habit reminder: amount done of today's goal, e.g. 500 ml of 2 L so far.")
    } ?? String(localized: "Today's goal: \(goal).", comment: "Habit reminder, e.g. Today's goal: 2 L.")
    return (title, body)
}

/// Today's reminders pace off the last log, so a glass drunk at 10:15 pushes
/// the next nudge out instead of it firing on a fixed grid. Once the goal is
/// met, the rest of today goes quiet.
private func minutesFor(_ habit: Habit, _ every: Int, _ lastLogged: Minutes?) -> [Minutes] {
    let start = lastLogged.map { $0 + every } ?? habit.windowFrom
    guard start <= habit.windowTo else { return [] }
    return Array(stride(from: start, through: habit.windowTo, by: every))
}

public func planHabitReminders(_ input: HabitReminderInput) -> [PlannedNotification] {
    let hours = input.horizonHours ?? defaultHorizonHours
    let horizonEnd = input.now.addingTimeInterval(Double(hours) * 3600)
    let today = today(in: input.timeZone, now: input.now)
    let days = Int((Double(hours) / 24).rounded(.up)) + 1
    var planned: [PlannedNotification] = []

    for habit in input.habits {
        guard habit.deletedAt == nil, !habit.isArchived, let every = habit.remindEveryMin, every > 0 else { continue }

        let totals = dailyTotals(input.logs, habit.id)

        for offset in 0..<days {
            let date = today.adding(days: offset)
            if !isHabitDue(habit, date) { continue }
            let isToday = offset == 0
            let total = totals[date] ?? 0
            if isToday && isGoalMet(habit, total) { continue }

            let lastLogged = isToday ? lastLogMinute(input.logs, habit.id, date) : nil
            let text = reminderText(habit, isToday ? total : nil)

            for minute in minutesFor(habit, every, lastLogged) {
                if inQuietHours(minute, input.quietHours) { continue }
                let fireAt = toInstant(date, minute, in: input.timeZone)
                if fireAt <= input.now || fireAt > horizonEnd { continue }

                planned.append(PlannedNotification(
                    id: "habit:\(habit.id):\(date):\(minute)",
                    kind: .habit,
                    fireAt: fireAt,
                    title: text.title,
                    body: text.body,
                    categoryId: habitCategoryId(habit),
                    data: ["habitId": habit.id, "amount": String(habit.step)],
                    slot: habitSlot(habit.id)
                ))
            }
        }
    }

    return planned.sorted { $0.fireAt < $1.fireAt }
}
