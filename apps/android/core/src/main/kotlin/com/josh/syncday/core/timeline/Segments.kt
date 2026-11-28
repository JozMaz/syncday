package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.datesThrough
import com.josh.syncday.core.time.daysTo
import java.time.LocalDate

private fun clipToDay(occurrence: Occurrence, date: LocalDate): DaySegment? {
    if (occurrence.durationMin <= 0) return null
    val start = occurrence.startMinute - occurrence.date.daysTo(date) * MINUTES_PER_DAY
    val end = start + occurrence.durationMin
    if (end <= 0 || start >= MINUTES_PER_DAY) return null
    return DaySegment(
        key = "${occurrence.key}#$date",
        occurrenceKey = occurrence.key,
        ruleId = occurrence.ruleId,
        activityId = occurrence.activityId,
        date = date,
        occurrenceDate = occurrence.date,
        startMinute = maxOf(0, start),
        endMinute = minOf(MINUTES_PER_DAY, end),
        title = occurrence.title,
        notes = occurrence.notes,
        priority = occurrence.priority,
        isOverridden = occurrence.isOverridden,
        groupId = occurrence.groupId,
        authorId = occurrence.authorId,
        assigneeId = occurrence.assigneeId,
        continuesFromPrevDay = start < 0,
        continuesToNextDay = end > MINUTES_PER_DAY,
    )
}

fun segmentsForDay(occurrences: List<Occurrence>, date: LocalDate): List<DaySegment> =
    occurrences.mapNotNull { clipToDay(it, date) }.sortedWith(compareBy({ it.startMinute }, { it.endMinute }))

fun segmentsByDay(occurrences: List<Occurrence>, from: LocalDate, to: LocalDate): Map<LocalDate, List<DaySegment>> =
    from.datesThrough(to).associateWith { segmentsForDay(occurrences, it) }
