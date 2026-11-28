@file:Suppress("EnumEntryName")

package com.josh.syncday.core.domain

import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.WeekdayMask
import kotlinx.serialization.Serializable
import java.time.LocalDate

@Serializable
enum class Frequency { none, daily, weekly, monthly }

/**
 * Where an event's note and checklist live: `series` keeps one copy every repeat
 * shows, `day` gives each occurrence its own.
 */
@Serializable
enum class DetailScope { series, day }

/** A one-off event is a rule with `freq = none`: one model, one code path. */
@Serializable
data class ScheduleRule(
    override val id: String,
    val activityId: String,
    val title: String? = null,
    val notes: String? = null,
    val startMinute: Minutes,
    val durationMin: Minutes,
    val freq: Frequency = Frequency.none,
    val detailScope: DetailScope = DetailScope.series,
    val interval: Int = 1,
    val byWeekday: WeekdayMask? = null,
    val byMonthDay: Int? = null,
    val startDate: Day,
    val untilDate: Day? = null,
    val priority: Priority = Priority.none,
    override val groupId: String? = null,
    /** Who created it; survives edits by other members, so a card can say whose it is. */
    override val authorId: String? = null,
    /** The one member a group event is for, e.g. a shift; null means everyone. */
    val assigneeId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow {
    /** The day the rule's details are scoped to, or null when they belong to the event itself. */
    fun detailsScope(on: LocalDate): LocalDate? = detailsScopeOf(freq, detailScope, on)
}

fun detailsScopeOf(freq: Frequency, detailScope: DetailScope, date: LocalDate): LocalDate? =
    if (freq != Frequency.none && detailScope == DetailScope.day) date else null

@Serializable
enum class OverrideStatus { modified, cancelled }

/**
 * `occurrenceDate` always refers to the rule's original date. Moving an
 * occurrence to another day is a cancel plus a new one-off rule.
 */
@Serializable
data class OccurrenceOverride(
    override val id: String,
    val ruleId: String,
    val occurrenceDate: Day,
    val status: OverrideStatus = OverrideStatus.modified,
    val startMinute: Minutes? = null,
    val durationMin: Minutes? = null,
    val activityId: String? = null,
    val title: String? = null,
    val notes: String? = null,
    /** Null inherits the rule's priority. */
    val priority: Priority? = null,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow

fun overrideKey(ruleId: String, occurrenceDate: LocalDate): String = "$ruleId:$occurrenceDate"

@Serializable
enum class MarkOutcome { done, skipped }

/**
 * How one occurrence went, for the account that marked it. Private rather than
 * an override: ticking off a shared event must not tick it off for the group.
 */
@Serializable
data class OccurrenceMark(
    override val id: String,
    val ruleId: String,
    val occurrenceDate: Day,
    val outcome: MarkOutcome,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow

typealias MarkIndex = Map<String, MarkOutcome>

/** Two devices can mark the same occurrence offline; the later mark wins. */
fun indexMarks(marks: List<OccurrenceMark>): MarkIndex {
    val newest = HashMap<String, OccurrenceMark>()
    for (mark in marks) {
        val key = overrideKey(mark.ruleId, mark.occurrenceDate)
        val current = newest[key]
        if (current != null && mark.updatedAt <= current.updatedAt) continue
        newest[key] = mark
    }
    return newest.filterValues { !it.isDeleted }.mapValues { it.value.outcome }
}

fun MarkIndex.markOf(ruleId: String, occurrenceDate: LocalDate): MarkOutcome? = this[overrideKey(ruleId, occurrenceDate)]
