package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.TimeSpan
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.toInstant
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.ceil

/** An event from the phone's own calendar, cut to one day's hours. */
data class CalendarBlock(
    val id: String,
    val title: String,
    val calendarName: String,
    /** The calendar's own colour, as ARGB. */
    val color: Int,
    override val startMinute: Minutes,
    override val endMinute: Minutes,
    val startsAt: Instant,
) : TimeSpan

/**
 * An event cut to one day. Null when it misses the day, or lasts all day,
 * which belongs to the day as a whole rather than to its hours.
 */
fun calendarBlock(
    id: String, title: String, calendarName: String, color: Int, start: Instant, end: Instant, isAllDay: Boolean, on: LocalDate, zone: ZoneId,
): CalendarBlock? {
    if (isAllDay) return null
    val dayStart = toInstant(on, 0, zone)
    val dayEnd = toInstant(on.plusDays(1), 0, zone)
    if (end <= dayStart || start >= dayEnd) return null
    val startMinute = maxOf(0, ((start.toEpochMilli() - dayStart.toEpochMilli()) / 60_000).toInt())
    val endMinute = minOf(MINUTES_PER_DAY, ceil((minOf(end, dayEnd).toEpochMilli() - dayStart.toEpochMilli()) / 60_000.0).toInt())
    if (endMinute <= startMinute) return null
    return CalendarBlock("$id@$on", title, calendarName, color, startMinute, endMinute, start)
}

/** An all-day event, such as a birthday or a holiday: shown above the hours, taking no time from them. */
data class CalendarAllDay(val id: String, val title: String, val calendarName: String, val color: Int, val startsAt: Instant, val isBirthday: Boolean = false)

/** An all-day event on one of the days it covers; null for one with hours, or one that misses the day. */
fun calendarAllDay(
    id: String, title: String, calendarName: String, color: Int, start: Instant, end: Instant, isAllDay: Boolean,
    isBirthday: Boolean = false, on: LocalDate, zone: ZoneId,
): CalendarAllDay? {
    if (!isAllDay) return null
    val dayStart = toInstant(on, 0, zone)
    val dayEnd = toInstant(on.plusDays(1), 0, zone)
    if (end <= dayStart || start >= dayEnd) return null
    return CalendarAllDay("$id@$on", title, calendarName, color, start, isBirthday)
}
