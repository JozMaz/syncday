import Foundation
@testable import SyncdayCore

let testTimestamp = "2026-01-01T00:00:00.000Z"

/// Tests run in parallel, so default ids are unique rather than counted.
func uniqueId(_ prefix: String) -> Id {
    "\(prefix)-\(UUID().uuidString.prefix(8).lowercased())"
}

func makeActivity(
    id: Id = uniqueId("activity"), name: String = "Work", symbol: String = "laptopcomputer",
    color: ColorKey = .blue, defaultDurationMin: Int = 60, sortOrder: Int = 0,
    isArchived: Bool = false, groupId: Id? = nil, authorId: Id? = nil, deletedAt: Timestamp? = nil
) -> Activity {
    Activity(
        id: id, name: name, symbol: symbol, color: color, defaultDurationMin: defaultDurationMin,
        sortOrder: sortOrder, isArchived: isArchived, groupId: groupId, authorId: authorId,
        createdAt: testTimestamp, updatedAt: testTimestamp, deletedAt: deletedAt
    )
}

func makeRule(
    id: Id = uniqueId("rule"), activityId: Id = "activity-1", title: String? = nil,
    notes: String? = nil, startMinute: Minutes = 540, durationMin: Int = 60,
    freq: Frequency = .none, detailScope: DetailScope = .series, interval: Int = 1,
    byWeekday: WeekdayMask? = nil, byMonthDay: Int? = nil, startDate: LocalDate = "2026-08-24",
    untilDate: LocalDate? = nil, priority: Priority = .none, groupId: Id? = nil,
    authorId: Id? = nil, assigneeId: Id? = nil, deletedAt: Timestamp? = nil
) -> ScheduleRule {
    ScheduleRule(
        id: id, activityId: activityId, title: title, notes: notes, startMinute: startMinute,
        durationMin: durationMin, freq: freq, detailScope: detailScope, interval: interval,
        byWeekday: byWeekday, byMonthDay: byMonthDay, startDate: startDate, untilDate: untilDate,
        priority: priority, groupId: groupId, authorId: authorId, assigneeId: assigneeId,
        createdAt: testTimestamp, updatedAt: testTimestamp, deletedAt: deletedAt
    )
}

func makeOverride(
    id: Id = uniqueId("override"), ruleId: Id = "rule-1", occurrenceDate: LocalDate = "2026-08-24",
    status: OverrideStatus = .modified, startMinute: Minutes? = nil, durationMin: Int? = nil,
    activityId: Id? = nil, title: String? = nil, notes: String? = nil, priority: Priority? = nil,
    deletedAt: Timestamp? = nil
) -> OccurrenceOverride {
    OccurrenceOverride(
        id: id, ruleId: ruleId, occurrenceDate: occurrenceDate, status: status,
        startMinute: startMinute, durationMin: durationMin, activityId: activityId, title: title,
        notes: notes, priority: priority, createdAt: testTimestamp, updatedAt: testTimestamp,
        deletedAt: deletedAt
    )
}

func makeReminder(
    id: Id = uniqueId("reminder"), ruleId: Id = "rule-1", anchor: ReminderAnchor = .start,
    offsetMin: Int = -5, enabled: Bool = true, deletedAt: Timestamp? = nil
) -> Reminder {
    Reminder(
        id: id, ruleId: ruleId, anchor: anchor, offsetMin: offsetMin, enabled: enabled,
        createdAt: testTimestamp, updatedAt: testTimestamp, deletedAt: deletedAt
    )
}

func makeSegment(
    key: String = uniqueId("segment"), occurrenceKey: String = uniqueId("occurrence"),
    ruleId: Id = "rule-1", activityId: Id = "activity-1", date: LocalDate = "2026-08-24",
    occurrenceDate: LocalDate = "2026-08-24", startMinute: Minutes = 540, endMinute: Minutes? = nil,
    title: String? = nil, notes: String? = nil, priority: Priority = .none,
    isOverridden: Bool = false, groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil,
    continuesFromPrevDay: Bool = false, continuesToNextDay: Bool = false
) -> DaySegment {
    DaySegment(
        key: key, occurrenceKey: occurrenceKey, ruleId: ruleId, activityId: activityId, date: date,
        occurrenceDate: occurrenceDate, startMinute: startMinute, endMinute: endMinute ?? startMinute + 60,
        title: title, notes: notes, priority: priority, isOverridden: isOverridden, groupId: groupId,
        authorId: authorId, assigneeId: assigneeId, continuesFromPrevDay: continuesFromPrevDay,
        continuesToNextDay: continuesToNextDay
    )
}

func makeSegments(_ ranges: [(Minutes, Minutes)]) -> [DaySegment] {
    ranges.map { makeSegment(startMinute: $0.0, endMinute: $0.1) }
}
