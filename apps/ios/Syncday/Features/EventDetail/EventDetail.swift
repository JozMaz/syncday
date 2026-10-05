import SyncdayCore
import SyncdayData
import Foundation

/// An event as its detail shows it on one day: the series, and that day of it
/// when the event falls there.
struct EventDetail {
    let rule: ScheduleRule
    let activity: Activity?
    /// Nil when the event does not come round on the day, e.g. it was skipped.
    let occurrence: Occurrence?
    let mark: MarkOutcome?
    /// The day being looked at: what a checklist tick is recorded against.
    let date: LocalDate
    /// The day the note and checklist belong to, or nil when the series shares them.
    let scope: LocalDate?
    let notes: String

    init?(_ event: EventSnapshot, date: LocalDate) {
        guard let rule = event.rule else { return nil }
        let occurrence = event.occurrence(on: date)
        let day = occurrence?.date ?? date
        let scope = rule.detailsScope(on: day)
        self.rule = rule
        self.occurrence = occurrence
        activity = event.activities[occurrence?.activityId ?? rule.activityId]
        mark = occurrence.flatMap(event.mark(of:))
        self.date = day
        self.scope = scope
        // A day's own note is only ever the override's: falling back to the
        // series' would copy it into the day on the first save.
        notes = (scope.map { scope in event.overrides.first { $0.occurrenceDate == scope }?.notes } ?? rule.notes) ?? ""
    }

    var startMinute: Minutes { occurrence?.startMinute ?? rule.startMinute }
    var durationMin: DurationMinutes { occurrence?.durationMin ?? rule.durationMin }
    var color: ColorKey { activity?.color ?? .graphite }

    var title: String {
        occurrence?.title ?? rule.title ?? activity?.name ?? String(localized: "Untitled")
    }

    var range: String { formatRange(startMinute, startMinute + durationMin) }
    var duration: String { formatDuration(durationMin) }

    var dateLabel: String {
        toInstant(date, 12 * 60, in: .current).formatted(.dateTime.weekday(.wide).month(.wide).day())
    }
}
