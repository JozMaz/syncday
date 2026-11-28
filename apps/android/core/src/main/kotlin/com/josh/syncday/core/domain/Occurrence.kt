package com.josh.syncday.core.domain

import com.josh.syncday.core.time.Minutes
import java.time.LocalDate

/** A single materialised instance of a rule, before being clipped to a day. */
data class Occurrence(
    val key: String,
    val ruleId: String,
    val activityId: String,
    val date: LocalDate,
    val startMinute: Minutes,
    val durationMin: Minutes,
    val title: String? = null,
    val notes: String? = null,
    val priority: Priority = Priority.none,
    val isOverridden: Boolean = false,
    val groupId: String? = null,
    val authorId: String? = null,
    val assigneeId: String? = null,
)

/** Anything with a start and an end in minutes of the day. */
interface TimeSpan {
    val startMinute: Minutes
    val endMinute: Minutes
}

/** An occurrence clipped to one calendar day, ready to draw. */
data class DaySegment(
    val key: String,
    val occurrenceKey: String,
    val ruleId: String,
    val activityId: String,
    /** The day this segment is drawn on. */
    val date: LocalDate,
    /**
     * The day the occurrence started, which differs from `date` for the tail of
     * a block that ran past midnight. Notes and checklists key off this.
     */
    val occurrenceDate: LocalDate,
    override val startMinute: Minutes,
    override val endMinute: Minutes,
    val title: String? = null,
    val notes: String? = null,
    val priority: Priority = Priority.none,
    val isOverridden: Boolean = false,
    val groupId: String? = null,
    val authorId: String? = null,
    val assigneeId: String? = null,
    val continuesFromPrevDay: Boolean = false,
    val continuesToNextDay: Boolean = false,
) : TimeSpan {
    val durationMin: Minutes get() = endMinute - startMinute
}

fun occurrenceKey(ruleId: String, date: LocalDate): String = "$ruleId:$date"
