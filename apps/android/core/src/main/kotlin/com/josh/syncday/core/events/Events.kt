package com.josh.syncday.core.events

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.MarkIndex
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.domain.mergeActivityChoices
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.weekday
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.OccurrencePhase
import com.josh.syncday.core.timeline.phaseOf
import java.time.LocalDate

fun personalActivityChoices(activities: List<Activity>): List<Activity> =
    activities.filter { !it.isArchived && !it.isDeleted && it.groupId == null }

/** A group's own activities plus the personal ones it has no counterpart for. */
fun activityChoices(activities: List<Activity>, groupId: String?): List<Activity> {
    val personal = personalActivityChoices(activities)
    groupId ?: return personal
    val inGroup = activities.filter { it.groupId == groupId && !it.isArchived && !it.isDeleted }
    return mergeActivityChoices(inGroup, personal)
}

/** Lead times as Apple's Calendar offers them, in minutes before (negative) the start. */
val reminderOffsetLadder = listOf(0, -1, -2, -5, -10, -15, -30, -60, -120, -1440, -2880, -10080)

fun visibleReminderOffsets(selected: List<Int>): List<Int> = (reminderOffsetLadder + selected).toSortedSet().reversed()

enum class RepeatMode {
    Once, Days, Monthly;

    companion object {
        fun of(freq: Frequency): RepeatMode = when (freq) {
            Frequency.none -> Once
            Frequency.daily, Frequency.weekly -> Days
            Frequency.monthly -> Monthly
        }
    }
}

/** What the Repeat field holds: every day is stored as daily, some days as weekly with a mask. */
data class RepeatChoice(val freq: Frequency, val byWeekday: WeekdayMask? = null) {
    fun days(startingOn: LocalDate): WeekdayMask =
        if (freq == Frequency.daily) WeekdayMask.ALL else byWeekday ?: WeekdayMask.of(startingOn.weekday)

    companion object {
        fun days(mask: WeekdayMask): RepeatChoice =
            if (mask == WeekdayMask.ALL) RepeatChoice(Frequency.daily) else RepeatChoice(Frequency.weekly, mask)

        fun mode(mode: RepeatMode): RepeatChoice = when (mode) {
            RepeatMode.Once -> RepeatChoice(Frequency.none)
            RepeatMode.Days -> days(WeekdayMask.ALL)
            RepeatMode.Monthly -> RepeatChoice(Frequency.monthly)
        }
    }
}

enum class HistoryState { Done, Skipped, Missed }

data class HistoryEntry(val date: LocalDate, val state: HistoryState)

data class OccurrenceHistory(val entries: List<HistoryEntry>, val streak: Int, val doneRate: Double?)

private fun stateOf(occurrence: Occurrence, marks: MarkIndex, now: Moment): HistoryState? =
    when (marks.markOf(occurrence.ruleId, occurrence.date)) {
        MarkOutcome.done -> HistoryState.Done
        MarkOutcome.skipped -> HistoryState.Skipped
        null -> if (phaseOf(occurrence, now) is OccurrencePhase.Ended) HistoryState.Missed else null
    }

/** The latest settled repeats: a streak counts done ones and passes over skips, a miss breaks it. */
fun occurrenceHistory(occurrences: List<Occurrence>, marks: MarkIndex, now: Moment, limit: Int = 12): OccurrenceHistory {
    val entries = occurrences.mapNotNull { o -> stateOf(o, marks, now)?.let { HistoryEntry(o.date, it) } }.takeLast(limit)
    var streak = 0
    for (entry in entries.asReversed()) {
        if (entry.state == HistoryState.Missed) break
        if (entry.state == HistoryState.Done) streak++
    }
    val judged = entries.filter { it.state != HistoryState.Skipped }
    val done = judged.count { it.state == HistoryState.Done }
    return OccurrenceHistory(entries, streak, if (judged.isEmpty()) null else done.toDouble() / judged.size)
}

fun ruleHistory(rule: ScheduleRule, overrides: List<OccurrenceOverride>, marks: MarkIndex, now: Moment, limit: Int = 12): OccurrenceHistory? {
    val pace = when (rule.freq) {
        Frequency.none -> return null
        Frequency.daily -> 1
        Frequency.weekly -> 7
        Frequency.monthly -> 31
    }
    val range = DateRange(now.date.minusDays((pace * rule.interval * limit).toLong()), now.date)
    return occurrenceHistory(expandRules(listOf(rule), overrides, range).filter { it.ruleId == rule.id }, marks, now, limit)
}
