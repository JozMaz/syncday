private func clipToDay(_ occurrence: Occurrence, _ date: LocalDate) -> DaySegment? {
    if occurrence.durationMin <= 0 { return nil }

    let offsetDays = occurrence.date.days(to: date)
    let start = occurrence.startMinute - offsetDays * minutesPerDay
    let end = start + occurrence.durationMin
    if end <= 0 || start >= minutesPerDay { return nil }

    return DaySegment(
        key: "\(occurrence.key)#\(date)",
        occurrenceKey: occurrence.key,
        ruleId: occurrence.ruleId,
        activityId: occurrence.activityId,
        date: date,
        occurrenceDate: occurrence.date,
        startMinute: max(0, start),
        endMinute: min(minutesPerDay, end),
        title: occurrence.title,
        notes: occurrence.notes,
        priority: occurrence.priority,
        isOverridden: occurrence.isOverridden,
        groupId: occurrence.groupId,
        authorId: occurrence.authorId,
        assigneeId: occurrence.assigneeId,
        continuesFromPrevDay: start < 0,
        continuesToNextDay: end > minutesPerDay
    )
}

public func segmentsForDay(_ occurrences: [Occurrence], _ date: LocalDate) -> [DaySegment] {
    occurrences
        .compactMap { clipToDay($0, date) }
        .sorted { ($0.startMinute, $0.endMinute) < ($1.startMinute, $1.endMinute) }
}

public func segmentsByDay(_ occurrences: [Occurrence], from: LocalDate, to: LocalDate) -> [LocalDate: [DaySegment]] {
    Dictionary(uniqueKeysWithValues: from.dates(through: to).map { ($0, segmentsForDay(occurrences, $0)) })
}
