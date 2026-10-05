import SyncdayCore
import SyncdayData
import WidgetKit

/// One entry per block boundary in the next day, so the widget moves on by
/// itself; the app asks for a fresh timeline whenever the plan changes.
struct DayProvider: TimelineProvider {
    func placeholder(in context: Context) -> DayEntry {
        .empty
    }

    func getSnapshot(in context: Context, completion: @escaping @Sendable (DayEntry) -> Void) {
        Task { completion(await entries().first ?? .empty) }
    }

    func getTimeline(in context: Context, completion: @escaping @Sendable (Timeline<DayEntry>) -> Void) {
        Task {
            let entries = await entries()
            let refresh = entries.last.map { max($0.date, .now) }?.addingTimeInterval(60 * 60) ?? .now.addingTimeInterval(60 * 60)
            completion(Timeline(entries: entries.isEmpty ? [.empty] : entries, policy: .after(refresh)))
        }
    }

    private func entries() async -> [DayEntry] {
        let now = Date.now
        let moment = Moment(date: today(in: .current, now: now), minute: minuteOfDay(in: .current, now: now))
        guard let day = await WidgetStore.read({ try DaySnapshot.fetch($0, on: moment.date) }) else { return [] }
        return timelineTransitions(day.segments + day.nextDay, moment).map { minute in
            DayEntry(
                day: day,
                moment: Moment(date: moment.date.adding(days: minute / minutesPerDay), minute: minute % minutesPerDay)
            )
        }
    }
}
