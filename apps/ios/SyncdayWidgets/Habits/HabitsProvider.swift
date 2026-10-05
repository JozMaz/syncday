import SyncdayCore
import SyncdayData
import WidgetKit

/// Today's totals now, and an empty day from midnight so the widget resets on its own.
struct HabitsProvider: TimelineProvider {
    func placeholder(in context: Context) -> HabitsEntry {
        .empty
    }

    func getSnapshot(in context: Context, completion: @escaping @Sendable (HabitsEntry) -> Void) {
        Task { completion(await entries().first ?? .empty) }
    }

    func getTimeline(in context: Context, completion: @escaping @Sendable (Timeline<HabitsEntry>) -> Void) {
        Task {
            let entries = await entries()
            completion(Timeline(entries: entries.isEmpty ? [.empty] : entries, policy: .after(.now.addingTimeInterval(30 * 60))))
        }
    }

    private func entries() async -> [HabitsEntry] {
        let today = SyncdayCore.today(in: .current)
        let tomorrow = today.adding(days: 1)
        let locked = !isFeatureAllowed(WidgetStore.plan, .extraWidgets)
        guard let (snapshot, viewer) = await WidgetStore.read({ db in
            (try HabitSnapshot.fetch(db, on: today), try AccountData.owner(db))
        }) else { return [] }

        func items(on date: LocalDate, fresh: Bool) -> [HabitItem] {
            habitDays(snapshot.habits, snapshot.logs, viewerId: viewer, on: date)
                .filter { !$0.habit.isArchived && isHabitDue($0.habit, date) }
                .map { HabitItem($0, on: date, fresh: fresh) }
        }
        return [
            HabitsEntry(date: .now, habits: items(on: today, fresh: false), locked: locked),
            HabitsEntry(date: toInstant(tomorrow, 0, in: .current), habits: items(on: tomorrow, fresh: true), locked: locked),
        ]
    }
}
