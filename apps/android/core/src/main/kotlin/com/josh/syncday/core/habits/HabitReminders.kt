package com.josh.syncday.core.habits

import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.habitSlot
import com.josh.syncday.core.notifications.inQuietHours
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.time.today
import java.time.Instant
import java.time.ZoneId
import kotlin.math.ceil

/** A habit reminder's words, in the person's language. */
interface HabitWords {
    fun amount(amount: Int, unit: HabitUnit): String
    fun notDoneYet(): String
    fun waterTitle(): String
    fun soFar(done: String, goal: String): String
    fun goal(goal: String): String
}

/** The button a habit reminder carries: "Done", or one tap's amount such as "+250 ml". */
const val HABIT_LOG_ACTION = "log"

private const val DEFAULT_HORIZON_HOURS = 36

private fun reminderText(habit: Habit, total: Int?, words: HabitWords): Pair<String, String> {
    if (habit.kind == HabitKind.check) return habit.name to words.notDoneYet()
    val title = if (habit.kind == HabitKind.water) words.waterTitle() else habit.name
    val goal = words.amount(habit.target, habit.unit)
    val body = total?.let { words.soFar(words.amount(it, habit.unit), goal) } ?: words.goal(goal)
    return title to body
}

/**
 * Today's reminders pace off the last log, so a glass drunk at 10:15 pushes
 * the next nudge out instead of it firing on a fixed grid.
 */
private fun minutesFor(habit: Habit, every: Int, lastLogged: Minutes?): List<Minutes> {
    val start = lastLogged?.let { it + every } ?: habit.windowFrom
    if (start > habit.windowTo) return emptyList()
    return (start..habit.windowTo step every).toList()
}

/** Nudges through each habit's window until its goal is met, then the rest of today goes quiet. */
fun planHabitReminders(
    habits: List<Habit>,
    logs: List<HabitLog>,
    now: Instant,
    zone: ZoneId,
    quiet: QuietHours,
    words: HabitWords,
    horizonHours: Int = DEFAULT_HORIZON_HOURS,
): List<PlannedNotification> {
    val horizonEnd = now.plusSeconds(horizonHours * 3600L)
    val today = today(zone, now)
    val days = ceil(horizonHours / 24.0).toInt() + 1
    val planned = mutableListOf<PlannedNotification>()
    for (habit in habits) {
        val every = habit.remindEveryMin ?: continue
        if (habit.deletedAt != null || habit.isArchived || every <= 0) continue
        val totals = dailyTotals(logs, habit.id)
        for (offset in 0 until days) {
            val date = today.plusDays(offset.toLong())
            if (!habit.isDue(date)) continue
            val isToday = offset == 0
            val total = totals[date] ?: 0
            if (isToday && isGoalMet(habit.target, total)) continue
            val lastLogged = if (isToday) lastLogMinute(logs, habit.id, date) else null
            val (title, body) = reminderText(habit, if (isToday) total else null, words)
            for (minute in minutesFor(habit, every, lastLogged)) {
                if (inQuietHours(minute, quiet)) continue
                val fireAt = toInstant(date, minute, zone)
                if (fireAt <= now || fireAt > horizonEnd) continue
                planned += PlannedNotification(
                    id = "habit:${habit.id}:$date:$minute",
                    kind = NotificationKind.habit,
                    fireAt = fireAt,
                    title = title,
                    body = body,
                    action = HABIT_LOG_ACTION,
                    data = mapOf("habitId" to habit.id, "amount" to habit.step.toString()),
                    slot = habitSlot(habit.id),
                )
            }
        }
    }
    return planned.sortedBy { it.fireAt }
}
