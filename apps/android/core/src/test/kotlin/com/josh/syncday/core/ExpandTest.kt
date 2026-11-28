package com.josh.syncday.core

import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.OverrideStatus
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** The same cases as SyncdayCore's ExpandTests, so both apps materialise a rule identically. */
class ExpandTest {
    private fun range(from: String, to: String) = DateRange(day(from), day(to))
    private fun dates(vararg values: String) = values.map(::day)

    @Test fun materialisesAOneOffOnlyOnItsDate() =
        assertEquals(dates("2026-08-24"), expandRules(listOf(makeRule()), emptyList(), range("2026-08-20", "2026-08-30")).map { it.date })

    @Test fun repeatsDailyAndRespectsUntilDate() {
        val rule = makeRule(freq = Frequency.daily, untilDate = "2026-08-26")
        assertEquals(dates("2026-08-24", "2026-08-25", "2026-08-26"), expandRules(listOf(rule), emptyList(), range("2026-08-24", "2026-08-31")).map { it.date })
    }

    @Test fun honoursADailyInterval() {
        val rule = makeRule(freq = Frequency.daily, interval = 3)
        assertEquals(dates("2026-08-24", "2026-08-27", "2026-08-30", "2026-09-02"), expandRules(listOf(rule), emptyList(), range("2026-08-24", "2026-09-02")).map { it.date })
    }

    @Test fun firesWeeklyOnSelectedWeekdaysOnly() {
        val rule = makeRule(freq = Frequency.weekly, byWeekday = WeekdayMask.WORKDAYS)
        assertEquals(dates("2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28"), expandRules(listOf(rule), emptyList(), range("2026-08-24", "2026-08-30")).map { it.date })
    }

    @Test fun anchorsATwoWeekIntervalToWholeIsoWeeks() {
        val rule = makeRule(freq = Frequency.weekly, interval = 2, byWeekday = WeekdayMask.of(Weekday.MONDAY))
        assertEquals(dates("2026-08-24", "2026-09-07", "2026-09-21"), expandRules(listOf(rule), emptyList(), range("2026-08-24", "2026-09-30")).map { it.date })
    }

    @Test fun skipsMonthsWithoutA31st() {
        val rule = makeRule(freq = Frequency.monthly, byMonthDay = 31, startDate = "2026-01-31")
        assertEquals(dates("2026-01-31", "2026-03-31", "2026-05-31"), expandRules(listOf(rule), emptyList(), range("2026-01-01", "2026-06-30")).map { it.date })
    }

    @Test fun ignoresSoftDeletedRules() =
        assertTrue(expandRules(listOf(makeRule(freq = Frequency.daily, deletedAt = "2026-08-25T00:00:00.000Z")), emptyList(), range("2026-08-24", "2026-08-30")).isEmpty())

    @Test fun sortsByDateThenStartTime() {
        val evening = makeRule(startMinute = 1200, freq = Frequency.daily)
        val morning = makeRule(startMinute = 420, freq = Frequency.daily)
        assertEquals(listOf(420, 1200, 420, 1200), expandRules(listOf(evening, morning), emptyList(), range("2026-08-24", "2026-08-25")).map { it.startMinute })
    }

    @Test fun removesACancelledOccurrence() {
        val rule = makeRule(id = "rule-1", freq = Frequency.daily)
        val cancelled = makeOverride("rule-1", "2026-08-26", OverrideStatus.cancelled)
        assertEquals(dates("2026-08-24", "2026-08-25", "2026-08-27"), expandRules(listOf(rule), listOf(cancelled), range("2026-08-24", "2026-08-27")).map { it.date })
    }

    @Test fun reshapesOnlyTheOverriddenDay() {
        val rule = makeRule(id = "rule-1", startMinute = 1320, durationMin = 600, freq = Frequency.daily)
        val override = makeOverride("rule-1", "2026-08-25", startMinute = 1320, durationMin = 420)
        val found = expandRules(listOf(rule), listOf(override), range("2026-08-24", "2026-08-26"))
        assertEquals(listOf(600, 420, 600), found.map { it.durationMin })
        assertEquals(listOf(false, true, false), found.map { it.isOverridden })
    }

    @Test fun reachesBackToThePreviousDaysBlock() {
        val sleep = makeRule(startMinute = 1320, durationMin = 600, freq = Frequency.daily, startDate = "2026-08-20")
        assertEquals(dates("2026-08-24", "2026-08-25"), expandDay(listOf(sleep), emptyList(), day("2026-08-25")).map { it.date })
    }

    @Test fun letsAnOverrideClearThePriorityForOneDay() {
        val rule = makeRule(id = "r", priority = Priority.high)
        assertEquals(Priority.none, expandDay(listOf(rule), listOf(makeOverride("r", "2026-08-24", priority = Priority.none)), day("2026-08-24")).first().priority)
        assertEquals(Priority.high, expandDay(listOf(rule), listOf(makeOverride("r", "2026-08-24", title = "x")), day("2026-08-24")).first().priority)
    }
}
