package com.josh.syncday.ui.event

import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.weekday
import java.time.format.TextStyle
import java.util.Locale
import kotlin.math.abs

/** "Every day", "Weekdays", "Mon, Wed" for a set of days. */
fun Context.describeDays(mask: WeekdayMask): String = when (mask) {
    WeekdayMask.ALL -> getString(R.string.every_day)
    WeekdayMask.WORKDAYS -> getString(R.string.weekdays)
    WeekdayMask.WEEKEND -> getString(R.string.weekends)
    else -> listOf(Weekday.MONDAY, Weekday.TUESDAY, Weekday.WEDNESDAY, Weekday.THURSDAY, Weekday.FRIDAY, Weekday.SATURDAY, Weekday.SUNDAY)
        .filter { it in mask }
        .joinToString(", ") { java.time.DayOfWeek.of(if (it == Weekday.SUNDAY) 7 else it.index).getDisplayName(TextStyle.SHORT_STANDALONE, Locale.getDefault()) }
}

/** How a rule repeats, in words: "Every week · Mon, Wed", "Every 2 days", "Does not repeat". */
fun Context.describeRepeat(rule: ScheduleRule): String = when (rule.freq) {
    Frequency.none -> getString(R.string.does_not_repeat)
    Frequency.daily -> if (rule.interval == 1) getString(R.string.every_day) else resources.getQuantityString(R.plurals.every_days, rule.interval, rule.interval)
    Frequency.weekly -> {
        val days = describeDays(rule.byWeekday ?: WeekdayMask.of(rule.startDate.weekday))
        val every = if (rule.interval == 1) getString(R.string.every_week) else resources.getQuantityString(R.plurals.every_weeks, rule.interval, rule.interval)
        getString(R.string.joined, every, days)
    }
    Frequency.monthly -> if (rule.interval == 1) getString(R.string.every_month) else resources.getQuantityString(R.plurals.every_months, rule.interval, rule.interval)
}

/** "At time", "5m", "2h", "1 day", "2 weeks": how long before the start a reminder goes off. */
fun Context.describeReminder(offsetMin: Int): String {
    if (offsetMin == 0) return getString(R.string.at_time)
    val minutes = abs(offsetMin)
    return when {
        minutes % 10080 == 0 -> (minutes / 10080).let { if (it == 1) getString(R.string.one_week) else resources.getQuantityString(R.plurals.weeks, it, it) }
        minutes % MINUTES_PER_DAY == 0 -> (minutes / MINUTES_PER_DAY).let { if (it == 1) getString(R.string.one_day) else resources.getQuantityString(R.plurals.days, it, it) }
        minutes % 60 == 0 -> getString(R.string.duration_hours, minutes / 60)
        else -> getString(R.string.duration_minutes, minutes)
    }
}
