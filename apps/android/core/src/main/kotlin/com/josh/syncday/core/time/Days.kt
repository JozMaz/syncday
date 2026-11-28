package com.josh.syncday.core.time

import kotlinx.serialization.Serializable
import java.time.LocalDate
import java.time.temporal.ChronoUnit

/** Sunday is 0, matching JavaScript's `getUTCDay` and the bit layout the server stores. */
enum class Weekday { SUNDAY, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY;

    val index: Int get() = ordinal

    companion object {
        fun of(index: Int): Weekday = entries[Math.floorMod(index, 7)]
    }
}

/** A set of weekdays stored as a 7-bit integer, bit `n` for weekday `n`. */
@Serializable
@JvmInline
value class WeekdayMask(val raw: Int) {
    operator fun contains(weekday: Weekday): Boolean = raw and (1 shl weekday.index) != 0

    val weekdays: List<Weekday> get() = Weekday.entries.filter { it in this }

    fun with(weekday: Weekday, on: Boolean): WeekdayMask =
        WeekdayMask(if (on) raw or (1 shl weekday.index) else raw and (1 shl weekday.index).inv())

    companion object {
        fun of(vararg weekdays: Weekday): WeekdayMask = of(weekdays.asList())
        fun of(weekdays: Iterable<Weekday>): WeekdayMask = WeekdayMask(weekdays.fold(0) { mask, day -> mask or (1 shl day.index) })
        val ALL = WeekdayMask(0b111_1111)
        val WORKDAYS = of(Weekday.MONDAY, Weekday.TUESDAY, Weekday.WEDNESDAY, Weekday.THURSDAY, Weekday.FRIDAY)
        val WEEKEND = of(Weekday.SATURDAY, Weekday.SUNDAY)
    }
}

/** A calendar day carries no zone, so day arithmetic can never be shifted by daylight saving. */
val LocalDate.weekday: Weekday get() = Weekday.of(dayOfWeek.value % 7)

fun LocalDate.daysTo(other: LocalDate): Int = ChronoUnit.DAYS.between(this, other).toInt()

/** Whole calendar months between the two, ignoring the day of the month. */
fun LocalDate.monthsTo(other: LocalDate): Int = (other.year - year) * 12 + (other.monthValue - monthValue)

/** Anchor for `interval` arithmetic on weekly rules, matching RFC 5545 WKST=MO. */
val LocalDate.startOfIsoWeek: LocalDate get() = minusDays(((weekday.index + 6) % 7).toLong())

/** Every day from this one through `end`, inclusive. */
fun LocalDate.datesThrough(end: LocalDate): List<LocalDate> =
    if (this > end) emptyList() else (0..daysTo(end)).map { plusDays(it.toLong()) }

/** The first day of the week holding this day, for a week that starts on `weekStart`. */
fun LocalDate.startOfWeek(weekStart: Int): LocalDate = minusDays(Math.floorMod(weekday.index - weekStart, 7).toLong())

/** `YYYY-MM-DD`, as the server stores days. */
fun LocalDate.wire(): String = toString()

fun parseDay(value: String): LocalDate? =
    if (Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(value)) runCatching { LocalDate.parse(value) }.getOrNull() else null
