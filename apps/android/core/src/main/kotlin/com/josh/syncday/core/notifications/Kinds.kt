@file:Suppress("EnumEntryName")

package com.josh.syncday.core.notifications

import java.time.Instant

/** Headroom under what the phone will hold, shared by every kind. */
const val SCHEDULE_BUDGET = 50

enum class NotificationKind { event, habit, digest, focus, nudge }

/** One notification to show at a moment, with what it opens and the button it offers. */
data class PlannedNotification(
    val id: String,
    val kind: NotificationKind,
    val fireAt: Instant,
    val title: String,
    val body: String,
    /** Which button the notification carries, if any: a habit's log or the review's carry-over. */
    val action: String? = null,
    val data: Map<String, String> = emptyMap(),
    /** A newer notification in the same slot replaces the one before it. */
    val slot: String? = null,
)

/** Every reminder about the day's plan shares one slot: what is now and what is next. */
const val EVENT_SLOT = "events"

fun habitSlot(habitId: String): String = "habit:$habitId"

/**
 * Slots kept for everything that is not an event reminder. Events take what
 * is left, including any reserved slot that went unused.
 */
val reservedSlots = mapOf(
    NotificationKind.habit to 8, NotificationKind.digest to 2, NotificationKind.focus to 2, NotificationKind.nudge to 7,
)

fun mergePlans(plans: Map<NotificationKind, List<PlannedNotification>>, total: Int = SCHEDULE_BUDGET): List<PlannedNotification> {
    val reserved = NotificationKind.entries.flatMap { kind ->
        val slots = reservedSlots[kind] ?: return@flatMap emptyList()
        plans[kind].orEmpty().sortedBy { it.fireAt }.take(slots)
    }
    val kept = reserved.sortedBy { it.fireAt }.take(maxOf(0, total))
    val events = plans[NotificationKind.event].orEmpty().sortedBy { it.fireAt }.take(maxOf(0, total - kept.size))
    return (kept + events).sortedBy { it.fireAt }
}
