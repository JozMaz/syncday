package com.josh.syncday.core.planning

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.inQuietHours
import com.josh.syncday.core.time.Minutes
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
    /** Taken in turn, one a day, so the mornings do not all say the same. */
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

        val message = nudge.messages[Math.floorMod(date.toEpochDay(), count.toLong()).toInt()]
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
