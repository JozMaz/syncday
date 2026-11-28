package com.josh.syncday.core.time

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

/**
 * The one bridge from wall-clock to absolute time, used when handing a moment
 * to the alarm scheduler. An hour repeated on a fall-back day resolves to the
 * earlier instant; a time erased by a spring-forward gap resolves to the moment
 * the clock jumps past it.
 */
fun toInstant(date: LocalDate, minute: Minutes, zone: ZoneId): Instant {
    val day = date.plusDays(floorDiv(minute, MINUTES_PER_DAY).toLong())
    val minuteOfDay = normalizeMinute(minute)
    val local = LocalDateTime.of(day, LocalTime.of(minuteOfDay / 60, minuteOfDay % 60))
    val transition = zone.rules.getTransition(local)
    if (transition != null && transition.isGap) return transition.instant
    return local.atZone(zone).withEarlierOffsetAtOverlap().toInstant()
}

fun today(zone: ZoneId = ZoneId.systemDefault(), now: Instant = Instant.now()): LocalDate = now.atZone(zone).toLocalDate()

fun minuteOfDay(zone: ZoneId = ZoneId.systemDefault(), now: Instant = Instant.now()): Minutes {
    val time = now.atZone(zone).toLocalTime()
    return time.hour * 60 + time.minute
}
