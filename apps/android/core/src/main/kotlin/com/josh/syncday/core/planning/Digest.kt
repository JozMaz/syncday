package com.josh.syncday.core.planning

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkIndex
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.inQuietHours
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.time.today
import com.josh.syncday.core.timeline.completionOf
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** The morning briefing's and evening review's words, in the person's language. */
interface DigestWords {
    fun briefingTitle(): String
    fun reviewTitle(): String
    fun nothingPlanned(): String
    fun firstPlanFallback(): String
    fun onePlan(name: String, time: String): String
    fun plans(count: Int, name: String, time: String): String
    fun important(count: Int): String
    fun reviewEmpty(): String
    fun settled(total: Int): String
    fun soFar(done: Int, total: Int): String
}

/** The evening review's button: move what is left over to tomorrow. */
const val CARRY_ACTION = "carry"

private fun briefingBody(segments: List<DaySegment>, activities: Map<String, Activity>, words: DigestWords): String {
    val own = segments.filter { !it.continuesFromPrevDay }
    val first = own.firstOrNull() ?: return words.nothingPlanned()
    val name = first.title ?: activities[first.activityId]?.name ?: words.firstPlanFallback()
    val time = formatMinutes(first.startMinute)
    val important = own.count { it.priority == Priority.high }
    val summary = if (own.size == 1) words.onePlan(name, time) else words.plans(own.size, name, time)
    return if (important > 0) "$summary ${words.important(important)}" else summary
}

private fun reviewBody(segments: List<DaySegment>, marks: MarkIndex, words: DigestWords): String {
    val completion = completionOf(segments, marks)
    if (completion.total == 0) return words.reviewEmpty()
    val open = completion.total - completion.done - completion.missed
    return if (open == 0) words.settled(completion.total) else words.soFar(completion.done, completion.total)
}

/**
 * A morning briefing and an evening review, today and tomorrow, re-planned
 * whenever the schedule changes so the counts stay current.
 */
fun planDigests(
    briefingMinute: Minutes?,
    reviewMinute: Minutes?,
    days: Map<LocalDate, List<DaySegment>>,
    activities: Map<String, Activity>,
    marks: MarkIndex,
    quiet: QuietHours,
    now: Instant,
    zone: ZoneId,
    words: DigestWords,
): List<PlannedNotification> {
    val today = today(zone, now)
    val out = mutableListOf<PlannedNotification>()
    for (date in listOf(today, today.plusDays(1))) {
        val segments = days[date].orEmpty()
        val entries = listOfNotNull(
            briefingMinute?.let { Entry("digest:briefing:$date", it, words.briefingTitle(), briefingBody(segments, activities, words), null) },
            reviewMinute?.let { Entry("digest:review:$date", it, words.reviewTitle(), reviewBody(segments, marks, words), CARRY_ACTION) },
        )
        for (entry in entries) {
            if (inQuietHours(entry.minute, quiet)) continue
            val fireAt = toInstant(date, entry.minute, zone)
            if (fireAt <= now) continue
            out += PlannedNotification(
                id = entry.id,
                kind = NotificationKind.digest,
                fireAt = fireAt,
                title = entry.title,
                body = entry.body,
                action = entry.action,
                data = mapOf("date" to date.toString()),
            )
        }
    }
    return out.sortedBy { it.fireAt }
}

private class Entry(val id: String, val minute: Minutes, val title: String, val body: String, val action: String?)
