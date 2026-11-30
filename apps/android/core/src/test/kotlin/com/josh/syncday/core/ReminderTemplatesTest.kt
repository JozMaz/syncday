package com.josh.syncday.core

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.ReminderTemplates
import com.josh.syncday.core.notifications.ReminderWording
import com.josh.syncday.core.notifications.planNotifications
import com.josh.syncday.core.planning.NudgeText
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

/** Ported from the iPhone's ReminderTemplatesTests. */
class ReminderTemplatesTest {
    private val tz = ZoneId.of("Europe/Prague")
    private val names = listOf("Call", "Gym", "Walk")

    private fun plan(wording: ReminderWording): List<PlannedNotification> {
        val activities: Map<String, Activity> = names.associate { "activity-$it" to makeActivity(id = "activity-$it", name = it) }
        val rules = names.map { makeRule(id = "rule-$it", activityId = "activity-$it", startMinute = if (it == "Walk") 900 else 840, durationMin = 30) }
        return planNotifications(
            occurrences = expandRules(rules, emptyList(), DateRange(day("2026-08-24"), day("2026-08-24"))),
            reminders = listOf(makeReminder(ruleId = "rule-Call", offsetMin = -5)),
            activities = activities,
            defaults = emptyList(),
            quiet = QuietHours(false, 0, 0),
            zone = tz,
            now = Instant.parse("2026-08-24T06:00:00Z"),
            words = EnglishWords,
            wording = wording,
        ).sortedBy { it.fireAt }
    }

    @Test
    fun fillsEveryPartTheAdminWrote() {
        val first = plan(
            ReminderWording(title = "⏰ {title}", countdown = "{countdown} ({time})", alongside = "👯 With {names}", next = "👉 Then {next} at {time}"),
        ).first()
        assertEquals("⏰ Call", first.title)
        assertEquals("Starts in 5 min (14:00)\n👯 With Gym\n👉 Then Walk at 15:00", first.body)
    }

    @Test
    fun keepsTheAppsOwnWordsWhereAPartIsLeftEmpty() {
        val first = plan(ReminderWording(title = "⏰ {title}")).first()
        assertEquals("⏰ Call", first.title)
        assertEquals("Starts in 5 min · 14:00\nAt the same time: Gym\nNext: Walk · 15:00", first.body)
        assertEquals("Call", plan(ReminderWording.BUILT_IN).first().title)
    }

    @Test
    fun picksTheAppsLanguageAndReadsWhatTheServerSends() {
        val part = """{"en":"","cs":"","pl":""}"""
        val json = """{"title":{"en":"⏰ {title}","cs":"🔔 {title}","pl":""},"countdown":$part,"other":$part,"alongside":$part,"next":$part}"""
        val templates = Json.decodeFromString(ReminderTemplates.serializer(), json)
        assertEquals("🔔 {title}", templates.wording("cs").title)
        assertEquals("⏰ {title}", templates.wording("en-GB").title)
        assertNull(templates.wording("pl").title)
        assertNull(templates.wording("en").next)
    }
}
