package com.josh.syncday.core

import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.groups.defaultProfileColour
import com.josh.syncday.core.groups.groupColour
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.buildNowSnapshot
import com.josh.syncday.core.timeline.conflictsFor
import com.josh.syncday.core.timeline.findGaps
import com.josh.syncday.core.timeline.segmentsForDay
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.ZoneId

class TimelineTest {
    private val date = day("2026-08-25")

    private fun segments(vararg rules: com.josh.syncday.core.domain.ScheduleRule) = segmentsForDay(expandDay(rules.toList(), emptyList(), date), date)

    @Test fun clipsLastNightsSleepToTheMorning() {
        val sleep = makeRule(startMinute = 1320, durationMin = 600, freq = Frequency.daily, startDate = "2026-08-20")
        val day = segments(sleep)
        assertEquals(listOf(0 to 480, 1320 to 1440), day.map { it.startMinute to it.endMinute })
        assertTrue(day.first().continuesFromPrevDay)
        assertEquals(day("2026-08-24"), day.first().occurrenceDate)
    }

    @Test fun findsOnlyDirectConflicts() {
        val a = makeRule(id = "a", startMinute = 540, durationMin = 60, startDate = "2026-08-25")
        val b = makeRule(id = "b", startMinute = 570, durationMin = 60, startDate = "2026-08-25")
        val c = makeRule(id = "c", startMinute = 620, durationMin = 30, startDate = "2026-08-25")
        val conflicts = conflictsFor(segments(a, b, c))
        assertEquals(listOf("b"), conflicts.getValue("a:2026-08-25#2026-08-25").map { it.ruleId })
        assertEquals(listOf("a", "c"), conflicts.getValue("b:2026-08-25#2026-08-25").map { it.ruleId })
    }

    @Test fun offersFreeTimeOnlyBetweenPlans() {
        val a = makeRule(startMinute = 540, durationMin = 60, startDate = "2026-08-25")
        val b = makeRule(startMinute = 720, durationMin = 30, startDate = "2026-08-25")
        val tiny = makeRule(startMinute = 755, durationMin = 30, startDate = "2026-08-25")
        assertEquals(listOf(600 to 720), findGaps(segments(a, b, tiny)).map { it.startMinute to it.endMinute })
    }

    @Test fun putsTheInnermostRunningBlockFirst() {
        val work = makeRule(id = "work", startMinute = 540, durationMin = 480, startDate = "2026-08-25")
        val meeting = makeRule(id = "meeting", startMinute = 600, durationMin = 30, startDate = "2026-08-25")
        val now = buildNowSnapshot(segments(work, meeting), Moment(date, 610))
        assertEquals("meeting", now.current?.ruleId)
        assertEquals(listOf("meeting", "work"), now.running.map { it.ruleId })
        assertEquals(20, now.remainingMin)
    }

    /** Expected values come from the server's TypeScript FNV-1a. */
    @Test fun hashesColoursLikeEveryOtherClient() {
        assertEquals(ColorKey.blue, defaultProfileColour("user-1"))
        assertEquals(ColorKey.orange, defaultProfileColour("0193c5a2-7e1f-7a3b-9c2d-1f2e3d4c5b6a"))
        assertEquals(ColorKey.lime, defaultProfileColour("ěšč😀"))
        assertEquals(ColorKey.coral, groupColour("user-1"))
        assertEquals(ColorKey.violet, groupColour("ěšč😀"))
    }

    @Test fun mintsTimeOrderedUuidV7() {
        val id = newId(1_700_000_000_000)
        assertTrue(Regex("^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$").matches(id))
        assertEquals(1_700_000_000_000, timestampOf(id))
    }

    @Test fun resolvesASpringForwardGapToTheJump() {
        val prague = ZoneId.of("Europe/Prague")
        assertEquals(Instant.parse("2026-03-29T01:00:00Z"), toInstant(day("2026-03-29"), 150, prague))
        assertEquals(Instant.parse("2026-10-25T00:30:00Z"), toInstant(day("2026-10-25"), 150, prague))
    }
}
