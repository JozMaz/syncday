package com.josh.syncday.core

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.planning.EmptyDayNudge
import com.josh.syncday.core.planning.NUDGE_SLOT
import com.josh.syncday.core.planning.NudgeMessage
import com.josh.syncday.core.planning.NudgeText
import com.josh.syncday.core.planning.messageIndex
import com.josh.syncday.core.planning.planEmptyDayNudges
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.toInstant
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/** Ported case by case from the iPhone's EmptyDayNudgeTests; 2026-09-28 is a Monday. */
class EmptyDayNudgeTest {
    private val tz = ZoneId.of("Europe/Prague")
    private val quietOff = QuietHours(false, 0, 0)
    private val week: List<LocalDate> = (0L until 7L).map { day("2026-09-28").plusDays(it) }
    private val morning = NudgeMessage(NudgeText(en = "Good morning ☀️", cs = "Dobré ráno ☀️"), NudgeText(en = "Plan your day.", cs = "Naplánujte si den."))

    private fun nudge(
        enabled: Boolean = true,
        weekdays: WeekdayMask = WeekdayMask.of(Weekday.MONDAY, Weekday.WEDNESDAY, Weekday.FRIDAY),
        messages: List<NudgeMessage> = listOf(morning),
    ) = EmptyDayNudge(enabled, 480, weekdays, messages)

    private fun plan(
        nudge: EmptyDayNudge,
        planned: Map<LocalDate, List<DaySegment>> = emptyMap(),
        briefing: Set<LocalDate> = emptySet(),
        quiet: QuietHours = quietOff,
        language: String = "en",
        now: Instant = toInstant(day("2026-09-28"), 420, tz),
    ): List<PlannedNotification> =
        planEmptyDayNudges(nudge, week.associateWith { planned[it].orEmpty() }, briefing, quiet, language, now, tz)

    @Test
    fun comesOnlyOnTheChosenDaysWithNothingPlanned() {
        val result = plan(nudge(), planned = mapOf(day("2026-09-30") to listOf(makeSegment(date = "2026-09-30"))))
        assertEquals(listOf("nudge:2026-09-28", "nudge:2026-10-02"), result.map { it.id })
        assertEquals(toInstant(day("2026-09-28"), 480, tz), result.first().fireAt)
        assertEquals(NotificationKind.nudge, result.first().kind)
        assertEquals(NUDGE_SLOT, result.first().slot)
        assertEquals(mapOf("date" to "2026-09-28"), result.first().data)
    }

    @Test
    fun skipsAMorningAlreadyGoneAndOneTheBriefingCovers() {
        val result = plan(nudge(), briefing = setOf(day("2026-10-02")), now = toInstant(day("2026-09-28"), 600, tz))
        assertEquals(listOf("nudge:2026-09-30"), result.map { it.id })
    }

    @Test
    fun treatsWhatRunsOnFromTheNightBeforeAsNothingPlanned() {
        val night = makeSegment(date = "2026-09-28", startMinute = 0, endMinute = 360, continuesFromPrevDay = true)
        assertEquals("nudge:2026-09-28", plan(nudge(), planned = mapOf(day("2026-09-28") to listOf(night))).first().id)
    }

    @Test
    fun speaksTheAppsLanguageAndFallsBackToEnglish() {
        assertEquals("Dobré ráno ☀️", plan(nudge(), language = "cs").first().title)
        assertEquals("Plan your day.", plan(nudge(), language = "pl-PL").first().body)
    }

    @Test
    fun takesTheMessagesInTurnDayByDayAsTheIphoneDoes() {
        val other = NudgeMessage(NudgeText(en = "One thing 🎯"), NudgeText(en = "Pick it."))
        val titles = plan(nudge(weekdays = WeekdayMask.ALL, messages = listOf(morning, other))).map { it.title }
        assertEquals(7, titles.size)
        assertEquals(setOf("Good morning ☀️", "One thing 🎯"), titles.toSet())
        assertTrue(titles.zipWithNext().all { (a, b) -> a != b })
    }

    @Test
    fun givesEachChosenDayItsOwnMessageMondayFirst() {
        val messages = listOf("Monday", "Wednesday", "Friday").map { NudgeMessage(NudgeText(en = it), NudgeText(en = "Plan it.")) }
        val twoWeeks = (0L until 14L).map { day("2026-09-28").plusDays(it) }
        val result = planEmptyDayNudges(
            nudge(messages = messages), twoWeeks.associateWith { emptyList() }, emptySet(), quietOff, "en",
            toInstant(day("2026-09-28"), 420, tz), tz,
        )
        assertEquals(listOf("Monday", "Wednesday", "Friday", "Monday", "Wednesday", "Friday"), result.map { it.title })
    }

    @Test
    fun takesTurnsWeekByWeekWhenThereAreMoreMessagesThanDaysAsTheIphoneDoes() {
        val messages = listOf("A", "B", "C", "D").map { NudgeMessage(NudgeText(en = it), NudgeText(en = "x")) }
        val mondays = (0L until 4L).map { day("2026-09-28").plusDays(7 * it) }
        val titles = mondays.map { messages[messageIndex(it, WeekdayMask.of(Weekday.MONDAY), messages.size)].title.en }
        assertEquals(setOf("A", "B", "C", "D"), titles.toSet())
    }

    @Test
    fun staysSilentWhenTurnedOffOrInQuietHours() {
        assertTrue(plan(nudge(enabled = false)).isEmpty())
        assertTrue(plan(nudge(), quiet = QuietHours(true, 1320, 540)).isEmpty())
        assertTrue(plan(nudge(messages = emptyList())).isEmpty())
    }

    @Test
    fun readsTheAdminsSettingsAsTheServerSendsThem() {
        val json = """{"enabled":true,"minute":450,"weekdays":42,"messages":[{"title":{"en":"Hi","cs":"Ahoj","pl":""},"body":{"en":"Plan","cs":"Plánujte","pl":""}}]}"""
        val decoded = Json.decodeFromString(EmptyDayNudge.serializer(), json)
        assertEquals(WeekdayMask.of(Weekday.MONDAY, Weekday.WEDNESDAY, Weekday.FRIDAY), decoded.weekdays)
        assertEquals("Hi", decoded.messages.first().title.text("pl"))
    }
}
