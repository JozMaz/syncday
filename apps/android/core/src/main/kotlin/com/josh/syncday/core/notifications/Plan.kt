package com.josh.syncday.core.notifications

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.DefaultReminder
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.Reminder
import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.core.time.normalizeMinute
import com.josh.syncday.core.time.toInstant
import java.time.Instant
import java.time.ZoneId

data class QuietHours(val enabled: Boolean, val fromMinute: Minutes, val toMinute: Minutes)

/** Wraps past midnight: 22:00 to 08:00 covers the night. */
fun inQuietHours(minute: Minutes, quiet: QuietHours): Boolean {
    if (!quiet.enabled) return false
    val m = normalizeMinute(minute)
    return if (quiet.fromMinute <= quiet.toMinute) m >= quiet.fromMinute && m < quiet.toMinute else m >= quiet.fromMinute || m < quiet.toMinute
}

/** The words a reminder is written in, supplied in the person's language. */
interface ReminderWords {
    fun describe(offsetMin: Int, anchor: ReminderAnchor): String
    fun sameTime(names: List<String>): String
    /** The names joined as a sentence would, "Gym and Lunch". */
    fun names(names: List<String>): String
    fun next(title: String, time: String): String
}

private class EventReminder(val occurrence: Occurrence, val title: String, val startAt: Instant, val anchor: ReminderAnchor, val offsetMin: Int, val fireAt: Instant)
private class EventStart(val occurrence: Occurrence, val title: String, val startAt: Instant)

/**
 * Every reminder in the window, one notification per moment: a block's own
 * reminders, or the account's defaults when it has none, outside quiet hours
 * and still ahead. Reminders that fall together are merged into one.
 */
fun planNotifications(
    occurrences: List<Occurrence>,
    reminders: List<Reminder>,
    activities: Map<String, Activity>,
    defaults: List<DefaultReminder>,
    quiet: QuietHours,
    zone: ZoneId,
    now: Instant,
    words: ReminderWords,
    budget: Int = SCHEDULE_BUDGET,
    wording: ReminderWording = ReminderWording.BUILT_IN,
): List<PlannedNotification> {
    val byRule = reminders.filter { !it.isDeleted && it.enabled }.groupBy { it.ruleId }
    val planned = mutableListOf<EventReminder>()
    val starts = mutableListOf<EventStart>()
    for (occurrence in occurrences) {
        val activity = activities[occurrence.activityId]?.takeIf { !it.isDeleted } ?: continue
        val title = occurrence.title ?: activity.name
        val startAt = toInstant(occurrence.date, occurrence.startMinute, zone)
        starts += EventStart(occurrence, title, startAt)
        val specs = byRule[occurrence.ruleId]?.map { DefaultReminder(it.anchor, it.offsetMin) } ?: defaults
        for (spec in specs) {
            val anchorMinute = if (spec.anchor == ReminderAnchor.start) occurrence.startMinute else occurrence.startMinute + occurrence.durationMin
            val fireMinute = anchorMinute + spec.offsetMin
            if (inQuietHours(fireMinute, quiet)) continue
            val fireAt = toInstant(occurrence.date, fireMinute, zone)
            if (fireAt <= now) continue
            planned += EventReminder(occurrence, title, startAt, spec.anchor, spec.offsetMin, fireAt)
        }
    }
    val sortedStarts = starts.sortedWith(compareBy({ it.startAt }, { it.title }, { it.occurrence.key }))
    return planned.groupBy { it.fireAt }.values.map { moment(it, sortedStarts, words, wording) }
        .sortedBy { it.fireAt }
        .take(maxOf(0, budget))
}

private fun moment(group: List<EventReminder>, starts: List<EventStart>, words: ReminderWords, wording: ReminderWording): PlannedNotification {
    val ordered = group.sortedWith(compareBy<EventReminder>({ if (it.anchor == ReminderAnchor.start) 0 else 1 }, { it.startAt }, { it.occurrence.key }))
    val lead = ordered.first()
    val together = if (lead.anchor == ReminderAnchor.start) starts.filter { it.startAt == lead.startAt } else emptyList()
    val head = together.firstOrNull() ?: EventStart(lead.occurrence, lead.title, lead.startAt)
    val startingTogether = together.map { it.occurrence.key }.toSet()
    val countdown = words.describe(lead.offsetMin, lead.anchor)
    val startTime = formatMinutes(lead.occurrence.startMinute)
    val lines = mutableListOf(wording.countdown?.let { fill(it, mapOf("countdown" to countdown, "time" to startTime)) } ?: "$countdown · $startTime")
    lines += ordered.drop(1).filter { it.occurrence.key !in startingTogether }.map { other ->
        val said = words.describe(other.offsetMin, other.anchor)
        wording.other?.let { fill(it, mapOf("title" to other.title, "countdown" to said)) } ?: "${other.title} · $said"
    }
    val alongside = together.drop(1).map { it.title }
    if (alongside.isNotEmpty()) {
        lines += wording.alongside?.let { fill(it, mapOf("names" to words.names(alongside))) } ?: words.sameTime(alongside)
    }
    val mentioned = startingTogether + group.map { it.occurrence.key }
    val next = starts.firstOrNull { start ->
        start.occurrence.date == lead.occurrence.date && start.occurrence.key !in mentioned &&
            if (lead.anchor == ReminderAnchor.start) start.startAt > lead.startAt else start.startAt >= lead.fireAt
    }
    if (next != null) {
        val time = formatMinutes(next.occurrence.startMinute)
        lines += wording.next?.let { fill(it, mapOf("next" to next.title, "time" to time)) } ?: words.next(next.title, time)
    }
    return PlannedNotification(
        id = "${lead.occurrence.key}:${lead.anchor.name}:${lead.offsetMin}",
        kind = NotificationKind.event,
        fireAt = lead.fireAt,
        title = wording.title?.let { fill(it, mapOf("title" to head.title)) } ?: head.title,
        body = lines.joinToString("\n"),
        data = mapOf("ruleId" to head.occurrence.ruleId, "date" to head.occurrence.date.toString()),
        slot = EVENT_SLOT,
    )
}
