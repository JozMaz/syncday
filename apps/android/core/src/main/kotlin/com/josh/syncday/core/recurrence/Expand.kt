package com.josh.syncday.core.recurrence

import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.OverrideStatus
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.occurrenceKey
import com.josh.syncday.core.domain.overrideKey
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.datesThrough
import com.josh.syncday.core.time.daysTo
import com.josh.syncday.core.time.monthsTo
import com.josh.syncday.core.time.startOfIsoWeek
import com.josh.syncday.core.time.weekday
import java.time.LocalDate

data class DateRange(val from: LocalDate, val to: LocalDate)

fun ScheduleRule.occurs(on: LocalDate): Boolean {
    if (isDeleted || on < startDate) return false
    if (untilDate != null && on > untilDate) return false
    return when (freq) {
        Frequency.none -> on == startDate
        Frequency.daily -> startDate.daysTo(on) % interval == 0
        Frequency.weekly -> {
            val mask = byWeekday ?: WeekdayMask.of(startDate.weekday)
            mask.contains(on.weekday) && (startDate.startOfIsoWeek.daysTo(on.startOfIsoWeek) / 7) % interval == 0
        }
        // A rule on the 31st simply produces nothing in shorter months, as RFC 5545 has it.
        Frequency.monthly -> on.dayOfMonth == (byMonthDay ?: startDate.dayOfMonth) && startDate.monthsTo(on) % interval == 0
    }
}

private fun indexOverrides(overrides: List<OccurrenceOverride>): Map<String, OccurrenceOverride> =
    overrides.filter { !it.isDeleted }.associateBy { overrideKey(it.ruleId, it.occurrenceDate) }

/**
 * A block starting before the window can still reach into it (Sleep at 22:00
 * into the next morning), so the scan starts early enough for the longest spill.
 */
private fun spillDays(rules: List<ScheduleRule>, overrides: List<OccurrenceOverride>): Int {
    val longest = maxOf(rules.maxOfOrNull { it.durationMin } ?: 0, overrides.mapNotNull { it.durationMin }.maxOrNull() ?: 0)
    return (longest + MINUTES_PER_DAY - 1) / MINUTES_PER_DAY
}

private fun buildOccurrence(rule: ScheduleRule, date: LocalDate, override: OccurrenceOverride?): Occurrence? {
    if (override?.status == OverrideStatus.cancelled) return null
    return Occurrence(
        key = occurrenceKey(rule.id, date),
        ruleId = rule.id,
        activityId = override?.activityId ?: rule.activityId,
        date = date,
        startMinute = override?.startMinute ?: rule.startMinute,
        durationMin = override?.durationMin ?: rule.durationMin,
        title = override?.title ?: rule.title,
        notes = override?.notes ?: rule.notes,
        priority = override?.priority ?: rule.priority,
        isOverridden = override != null,
        groupId = rule.groupId,
        authorId = rule.authorId,
        assigneeId = rule.assigneeId,
    )
}

private fun overlaps(occurrence: Occurrence, range: DateRange): Boolean {
    val start = range.from.daysTo(occurrence.date) * MINUTES_PER_DAY + occurrence.startMinute
    val end = start + occurrence.durationMin
    val rangeEnd = (range.from.daysTo(range.to) + 1) * MINUTES_PER_DAY
    return end > 0 && start < rangeEnd
}

fun expandRules(rules: List<ScheduleRule>, overrides: List<OccurrenceOverride>, range: DateRange): List<Occurrence> {
    if (range.from > range.to) return emptyList()
    val active = rules.filter { !it.isDeleted }
    val index = indexOverrides(overrides)
    val scanFrom = range.from.minusDays(spillDays(active, overrides).toLong())
    val out = mutableListOf<Occurrence>()
    for (date in scanFrom.datesThrough(range.to)) {
        for (rule in active) {
            if (!rule.occurs(date)) continue
            val occurrence = buildOccurrence(rule, date, index[overrideKey(rule.id, date)]) ?: continue
            if (overlaps(occurrence, range)) out += occurrence
        }
    }
    return out.sortedWith(compareBy({ it.date }, { it.startMinute }))
}

fun expandDay(rules: List<ScheduleRule>, overrides: List<OccurrenceOverride>, on: LocalDate): List<Occurrence> =
    expandRules(rules, overrides, DateRange(on, on))
