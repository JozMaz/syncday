package com.josh.syncday.widgets

import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.SyncdayApplication
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.habits.habitDays
import com.josh.syncday.core.habits.isHabitDue
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.daysTo
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.time.today
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.buildNowSnapshot
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.core.timeline.timelineTransitions
import com.josh.syncday.data.db.Tables
import com.josh.syncday.ui.habitAmount
import java.time.LocalDate
import java.time.ZoneId

internal val Context.container: AppContainer get() = (applicationContext as SyncdayApplication).container

/** One block as a widget shows it. */
data class DayItem(
    val ruleId: String,
    val date: LocalDate,
    val title: String,
    val symbol: String,
    val color: ColorKey,
    val range: String,
    val startsAt: Long,
    val endsAt: Long,
)

/** What is on now, what comes next and the rest of the day, and when that next changes. */
data class DayEntry(val current: DayItem?, val next: DayItem?, val rest: List<DayItem>, val nextChange: Long?)

/** Today's blocks and tomorrow's, minus the after-midnight tail of one already on today. */
private suspend fun AppContainer.upcoming(today: LocalDate): Pair<List<DaySegment>, Map<String, com.josh.syncday.core.domain.Activity>> {
    val rules = store.live(Tables.rules)
    val overrides = store.live(Tables.overrides)
    val day = segmentsForDay(expandDay(rules, overrides, today), today)
    val shown = day.map { it.occurrenceKey }.toSet()
    val tomorrow = today.plusDays(1)
    val next = segmentsForDay(expandDay(rules, overrides, tomorrow), tomorrow).filterNot { it.continuesFromPrevDay && it.occurrenceKey in shown }
    return (day + next) to store.all(Tables.activities).associateBy { it.id }
}

/** Nil while nobody is signed in, so nothing of an account shows after it signs out. */
suspend fun dayEntry(context: Context): DayEntry? {
    val container = context.container
    if (!container.session.isSignedIn) return null
    val zone = ZoneId.systemDefault()
    val moment = Moment(today(zone), minuteOfDay(zone))
    val (segments, activities) = container.upcoming(moment.date)
    val untitled = context.getString(R.string.untitled)
    fun item(segment: DaySegment): DayItem {
        val activity = activities[segment.activityId]
        return DayItem(
            ruleId = segment.ruleId, date = segment.occurrenceDate,
            title = segment.title ?: activity?.name ?: untitled,
            symbol = activity?.symbol ?: "circle.fill",
            color = activity?.color ?: ColorKey.graphite,
            range = formatRange(segment.startMinute, segment.endMinute),
            startsAt = toInstant(segment.date, segment.startMinute, zone).toEpochMilli(),
            endsAt = toInstant(segment.date, segment.endMinute, zone).toEpochMilli(),
        )
    }
    val snapshot = buildNowSnapshot(segments, moment)
    val absolute = { segment: DaySegment -> moment.date.daysTo(segment.date) * MINUTES_PER_DAY + segment.startMinute }
    val nextStart = snapshot.next?.let(absolute)
    val rest = if (nextStart == null) emptyList() else segments.filter { absolute(it) > nextStart }.sortedBy(absolute).take(REST).map(::item)
    val change = timelineTransitions(segments, moment).firstOrNull { it > moment.minute }?.let { minute ->
        toInstant(moment.date.plusDays((minute / MINUTES_PER_DAY).toLong()), minute % MINUTES_PER_DAY, zone).toEpochMilli()
    }
    return DayEntry(snapshot.current?.let(::item), snapshot.next?.let(::item), rest, change)
}

private const val REST = 4

data class HabitItem(val name: String, val symbol: String, val color: ColorKey, val progress: Float, val amount: String, val streak: Int)

/** Habit widgets are a Pro extra; a lapsed plan shows the way back instead of the goals. */
data class HabitsEntry(val habits: List<HabitItem>, val locked: Boolean)

suspend fun habitsEntry(context: Context): HabitsEntry? {
    val container = context.container
    val account = container.session.account.value ?: return null
    if (!container.session.isSignedIn) return null
    val locked = !isFeatureAllowed(account.plan, PremiumFeature.ExtraWidgets)
    val day = today()
    val habits = container.store.live(Tables.habits)
    val logs = container.store.live(Tables.habitLogs)
    val items = habitDays(habits, logs, account.id, day)
        .filter { !it.habit.isArchived && isHabitDue(it.habit.byWeekday, day) }
        .map {
            HabitItem(
                it.habit.name, it.habit.symbol, it.habit.color, it.progress.toFloat(),
                context.getString(R.string.amount_of, context.habitAmount(it.total, it.habit.unit), context.habitAmount(it.habit.target, it.habit.unit)),
                it.streak,
            )
        }
    return HabitsEntry(items, locked)
}
