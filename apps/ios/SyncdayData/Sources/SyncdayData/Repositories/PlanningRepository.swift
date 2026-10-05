import SyncdayCore
import GRDB

public struct PlanningRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    /// Moves unfinished events from one day to another: the original is marked
    /// missed so the day keeps an honest record, and a one-off copy lands in the
    /// first free stretch of the target day. Only events already over are moved,
    /// and the copies always go to the viewer's own schedule.
    @discardableResult
    public func carryOver(from: LocalDate, to: LocalDate, now: Moment) async throws -> Int {
        try await database.writer.write { db in
            let rules = try RuleRepository.active().fetchAll(db)
            let overrides = try OverrideRepository.active().fetchAll(db)
            let marks = indexMarks(try MarkRepository.active().fetchAll(db))
            let segments = { (date: LocalDate) in segmentsForDay(expandDay(rules, overrides, on: date), date) }

            let items = unfinishedOn(segments(from), marks).filter { from < now.date || $0.endMinute <= now.minute }
            let slots = planRollover(items, segments(to), RolloverOptions(notBefore: to == now.date ? now.minute : 0))
            let byId = Dictionary(rules.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
            var moved = 0

            for slot in slots {
                guard let rule = byId[slot.segment.ruleId] else { continue }
                try MarkRepository.mark(rule.id, on: slot.segment.occurrenceDate, .skipped, db)
                try RuleRepository.create(
                    RuleDraft(
                        activityId: rule.activityId, title: rule.title, notes: rule.notes, startMinute: slot.startMinute,
                        durationMin: rule.durationMin, startDate: to, priority: rule.priority
                    ),
                    db
                )
                moved += 1
            }
            return moved
        }
    }
}
