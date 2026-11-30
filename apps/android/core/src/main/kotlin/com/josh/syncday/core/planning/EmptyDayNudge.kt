package com.josh.syncday.core.planning

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.inQuietHours
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.time.weekday
import kotlinx.serialization.Serializable
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** Words in each language the app speaks; one left empty falls back to English. */
@Serializable
data class NudgeText(val en: String, val cs: String = "", val pl: String = "") {
    /** [language] as the app reports its own, such as "cs" or "pl-PL". */
    fun text(language: String): String {
        val chosen = when (language.take(2)) {
            "cs" -> cs
            "pl" -> pl
            else -> en
        }
        return chosen.ifEmpty { en }
    }
}

@Serializable
data class NudgeMessage(val title: NudgeText, val body: NudgeText)

/** The morning note on a day with nothing planned, as set in the admin. */
@Serializable
data class EmptyDayNudge(
    val enabled: Boolean,
    /** Minute of the day, in the phone's own time zone. */
    val minute: Minutes,
    val weekdays: WeekdayMask,
    /**
     * One for each chosen day, Monday first: the first goes out on the first
     * chosen day of the week, the second on the next. With more messages than
     * days they take turns week by week; with fewer they repeat.
     */
    val messages: List<NudgeMessage>,
)

/** A newer nudge replaces an older one still showing, so they never pile up. */
const val NUDGE_SLOT = "nudge"

/**
 * A nudge for each chosen weekday ahead with nothing of its own planned. Only
 * what the phone knows of now counts, and every change plans them again.
 * [briefingDates] are the mornings the briefing covers, which says the same and more.
 */
fun planEmptyDayNudges(
    nudge: EmptyDayNudge,
    days: Map<LocalDate, List<DaySegment>>,
    briefingDates: Set<LocalDate>,
    quiet: QuietHours,
    language: String,
    now: Instant,
    zone: ZoneId,
): List<PlannedNotification> {
    val count = nudge.messages.size
    if (!nudge.enabled || count == 0 || inQuietHours(nudge.minute, quiet)) return emptyList()

    return days.keys.sorted().mapNotNull { date ->
        // Something running on from the night before leaves the day itself unplanned.
        val planned = days[date].orEmpty().any { !it.continuesFromPrevDay }
        if (date.weekday !in nudge.weekdays || date in briefingDates || planned) return@mapNotNull null
        val fireAt = toInstant(date, nudge.minute, zone)
        if (fireAt <= now) return@mapNotNull null

        val message = nudge.messages[messageIndex(date, nudge.weekdays, count)]
        PlannedNotification(
            id = "nudge:$date",
            kind = NotificationKind.nudge,
            fireAt = fireAt,
            title = message.title.text(language),
            body = message.body.text(language),
            data = mapOf("date" to date.toString()),
            slot = NUDGE_SLOT,
        )
    }
}

/** The week as the admin lists it. */
private val mondayFirst = listOf(
    Weekday.MONDAY, Weekday.TUESDAY, Weekday.WEDNESDAY, Weekday.THURSDAY, Weekday.FRIDAY, Weekday.SATURDAY, Weekday.SUNDAY,
)

/**
 * Which message a day gets: the chosen days are counted Monday first, week
 * after week since 1970, so every phone picks the same one on the same day,
 * iPhones included.
 */
internal fun messageIndex(date: LocalDate, weekdays: WeekdayMask, count: Int): Int {
    val chosen = mondayFirst.filter { it in weekdays }
    val position = chosen.indexOf(date.weekday).coerceAtLeast(0)
    // 1970-01-01 was a Thursday, so three days on, the weeks start on Monday.
    val week = Math.floorDiv(date.toEpochDay() + 3, 7L)
    return Math.floorMod(week * chosen.size + position, count.toLong()).toInt()
}
