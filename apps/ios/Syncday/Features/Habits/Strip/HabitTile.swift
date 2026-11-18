import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One goal: a tap logs a step, a long press offers undo and editing.
struct HabitTile: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let day: HabitDay
    let date: LocalDate

    private var habit: Habit { day.habit }
    /// Counted by Apple Health, so a tap fetches the latest count instead of adding to it.
    private var fromHealth: Bool { countsHealthSteps(habit) && environment.healthSteps.isOn }

    var body: some View {
        TileFrame(feedback: day.met ? .selection : .impact(weight: .light), action: fromHealth ? refresh : log) {
            ring
            TileLabel(title: Text(verbatim: habit.name), detail: amount)
            if fromHealth { HealthSource() }
            StreakFlame(streak: day.streak)
        }
        .contextMenu { menu }
        .sensoryFeedback(.success, trigger: day.met) { was, now in !was && now }
        .animation(.smooth, value: day)
        .accessibilityElement(children: .combine)
        .accessibilityHint(hint)
        .accessibilityAction(named: fromHealth ? "Update from Apple Health" : "Undo last", fromHealth ? refresh : undo)
    }

    private var ring: some View {
        let ramp = theme.ramp(habit.color)
        return Ring(progress: day.progress, tint: Color(ramp.base), track: Color(ramp.soft)) {
            Image(systemName: day.met ? "checkmark" : habit.symbol)
                .font(.system(size: 22, weight: .bold))
                .foregroundStyle(Color(day.met ? ramp.base : ramp.text))
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(day.met ? .pop : .bounce, trigger: day.total)
        }
        .frame(width: TileLayout.ring, height: TileLayout.ring)
        .overlay(alignment: .bottomTrailing) { FromMark(habit: habit) }
    }

    private var amount: String {
        if habit.kind == .check { return day.met ? String(localized: "Done") : String(localized: "Not yet") }
        switch habit.unit {
        // Millilitres turn into litres partway, so only they need the unit twice.
        case .ml: return "\(formatAmount(day.total, .ml)) / \(formatAmount(habit.target, .ml))"
        // The walking figure says what is counted; the word would not fit beside two big numbers.
        case .steps: return "\(day.total.formatted()) / \(habit.target.formatted())"
        default: return "\(day.total.formatted()) / \(formatAmount(habit.target, habit.unit))"
        }
    }

    @ViewBuilder
    private var menu: some View {
        Section(menuTitle) {
            if fromHealth {
                Button("Update from Apple Health", systemImage: "heart.fill", action: refresh)
            } else {
                Button("Undo last", systemImage: "arrow.uturn.backward", action: undo)
                    .disabled(day.total == 0)
            }
            if canEditHabit(habit, directory.viewerId, habit.groupId.flatMap { directory.access($0) }) {
                Button("Edit habit", systemImage: "pencil") { router.present(.habit(habit.id)) }
            }
        }
    }

    private var menuTitle: String {
        guard let author = habit.setBySomeoneElse(viewerId: directory.viewerId) else { return habit.name }
        return "\(habit.name) · " + String(localized: "from \(directory.name(of: author))")
    }

    private func log() {
        let logs = HabitLogRepository(environment.database)
        let (habit, date, minute) = (habit, date, minuteOfDay(in: .current))
        Task { try? await logs.log(habit, on: date, minute: minute, amount: habit.step) }
    }

    private var hint: Text {
        if fromHealth { return Text("Updates from Apple Health") }
        return habit.kind == .check ? Text("Marks it done") : Text("Adds \(formatAmount(habit.step, habit.unit))")
    }

    private func refresh() {
        Task { await environment.healthSteps.update() }
    }

    private func undo() {
        let logs = HabitLogRepository(environment.database)
        let (habitId, date, viewerId) = (habit.id, date, directory.viewerId)
        Task { try? await logs.undoLast(habitId, on: date, viewerId: viewerId) }
    }
}
