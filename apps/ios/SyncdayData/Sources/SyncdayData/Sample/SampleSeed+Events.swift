#if DEBUG
import SyncdayCore
import GRDB

extension SampleSeed {
    /// The rule, its checklist, and a done or skipped mark on most past days.
    /// Returns the days it was done.
    func seedEvent(_ event: SampleEvent, activityId: Id, groupId: Id?) throws -> (ScheduleRule, [LocalDate]) {
        let rule = try RuleRepository.create(
            RuleDraft(
                activityId: activityId, title: event.title.map(sampleText), notes: event.notes, startMinute: minutesOf(event.start),
                durationMin: event.minutes,
                freq: event.freq, byWeekday: event.freq == .weekly ? WeekdayMask(event.weekdays) : nil,
                startDate: event.freq == .none ? monday.adding(days: event.dayOffset) : firstDay,
                priority: event.priority, groupId: groupId
            ),
            db
        )
        let now = timestamp()
        for (index, text) in event.checklist.enumerated() {
            try db.savePending(
                ChecklistItem(
                    id: newId(), ruleId: rule.id, text: sampleText(text), sortOrder: index, groupId: groupId, createdAt: now, updatedAt: now
                ),
                now: now
            )
        }

        var done: [LocalDate] = []
        for day in daysBetween(firstDay, today) where occursOn(event, day, monday: monday) {
            let key = "\(event.activity)\(event.title ?? "")\(day)"
            if chance(key, 0.8) {
                try MarkRepository.mark(rule.id, on: day, .done, db)
                done.append(day)
            } else if chance("\(key)skip", 0.5) {
                try MarkRepository.mark(rule.id, on: day, .skipped, db)
            }
        }
        return (rule, done)
    }

    /// Focus rounds on the days deep work and study got done, so Insights has minutes to show.
    func seedFocus(_ event: SampleEvent, _ rule: ScheduleRule, done: [LocalDate]) throws -> [Id] {
        guard ["Focus", "Study"].contains(event.activity) else { return [] }
        var ids: [Id] = []
        for day in done {
            let minutes = event.activity == "Study" ? 25 : (chance("\(day)focus", 0.5) ? 75 : 50)
            let now = timestamp()
            let session = try db.savePending(
                FocusSession(
                    id: newId(), activityId: rule.activityId, ruleId: rule.id, date: day,
                    startedAt: instant(day, rule.startMinute), minutes: minutes, createdAt: now, updatedAt: now
                ),
                now: now
            )
            ids.append(session.id)
        }
        return ids
    }

    /// The viewer's own answers for the coming week of club sessions.
    func answerForViewer(_ event: SampleEvent, _ rule: ScheduleRule) throws {
        for day in today.dates(through: today.adding(days: 7)) where occursOn(event, day, monday: monday) {
            let answer: RsvpAnswer = chance("\(rule.title ?? "")\(day)rsvp", 0.75) ? .going : .maybe
            let now = timestamp()
            try db.savePending(
                EventResponse(
                    id: newId(), ruleId: rule.id, occurrenceDate: day, answer: answer, groupId: rule.groupId,
                    createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }
}
#endif
