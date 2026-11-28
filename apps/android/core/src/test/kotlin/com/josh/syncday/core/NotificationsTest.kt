package com.josh.syncday.core

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.DefaultReminder
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.Reminder
import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.focus.FocusConfig
import com.josh.syncday.core.focus.FocusState
import com.josh.syncday.core.focus.planFocusNotifications
import com.josh.syncday.core.habits.Habit
import com.josh.syncday.core.habits.HabitLog
import com.josh.syncday.core.habits.planHabitReminders
import com.josh.syncday.core.notifications.EVENT_SLOT
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.SCHEDULE_BUDGET
import com.josh.syncday.core.notifications.habitSlot
import com.josh.syncday.core.notifications.mergePlans
import com.josh.syncday.core.notifications.planNotifications
import com.josh.syncday.core.notifications.reservedSlots
import com.josh.syncday.core.planning.CARRY_ACTION
import com.josh.syncday.core.planning.RolloverOptions
import com.josh.syncday.core.planning.planDigests
import com.josh.syncday.core.planning.planRollover
import com.josh.syncday.core.planning.suggestForGap
import com.josh.syncday.core.planning.unfinishedOn
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.toInstant
import com.josh.syncday.core.timeline.Gap
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

private val tz = ZoneId.of("Europe/Prague")
private val now = Instant.parse("2026-08-24T06:00:00Z")
private val work = makeActivity(id = "activity-work", name = "Work")
private val quietOff = QuietHours(false, 1320, 480)
private fun iso(value: String) = Instant.parse(value)

/** The same cases as SyncdayCore's PlanTests and BudgetTests. */
class PlanNotificationsTest {
    private fun workOccurrences(): List<Occurrence> {
        val rule = makeRule(id = "rule-work", activityId = "activity-work", startMinute = 540, durationMin = 210, freq = Frequency.daily, startDate = "2026-08-24")
        return expandRules(listOf(rule), emptyList(), DateRange(day("2026-08-24"), day("2026-08-31")))
    }

    private fun plan(
        occurrences: List<Occurrence> = workOccurrences(), reminders: List<Reminder> = emptyList(),
        activities: Map<String, Activity> = mapOf(work.id to work),
        defaults: List<DefaultReminder> = listOf(DefaultReminder(ReminderAnchor.start, -5)),
        quiet: QuietHours = quietOff, at: Instant = now, budget: Int = SCHEDULE_BUDGET,
    ) = planNotifications(occurrences, reminders, activities, defaults, quiet, tz, at, EnglishWords, budget)

    @Test fun firesTheConfiguredLeadTimeBeforeTheBlock() {
        val first = plan().first()
        assertEquals(iso("2026-08-24T06:55:00Z"), first.fireAt)
        assertEquals("Work", first.title)
        assertEquals("Starts in 5 min · 09:00", first.body)
    }

    @Test fun dropsMomentsThatAlreadyPassed() =
        assertEquals(iso("2026-08-25T06:55:00Z"), plan(at = iso("2026-08-24T20:00:00Z")).first().fireAt)

    @Test fun prefersPerRuleRemindersOverTheGlobalDefault() {
        val result = plan(reminders = listOf(makeReminder("rule-work", offsetMin = -30), makeReminder("rule-work", ReminderAnchor.end, 0)))
        assertEquals("Starts in 30 min · 09:00", result[0].body)
        assertEquals("Ending now · 09:00", result[1].body)
    }

    @Test fun ignoresDisabledAndDeletedReminders() {
        val reminders = listOf(makeReminder("rule-work", offsetMin = -30, enabled = false), makeReminder("rule-work", offsetMin = -45, deletedAt = "2026-08-01T00:00:00Z"))
        assertEquals("Starts in 5 min · 09:00", plan(reminders = reminders).first().body)
    }

    @Test fun skipsBlocksWhoseActivityWasDeleted() {
        val deleted = makeActivity(id = "activity-work", deletedAt = "2026-08-01T00:00:00.000Z")
        assertTrue(plan(activities = mapOf(deleted.id to deleted)).isEmpty())
    }

    @Test fun suppressesRemindersInsideQuietHours() = assertTrue(plan(quiet = QuietHours(true, 480, 600)).isEmpty())

    @Test fun handlesAQuietWindowThatWrapsPastMidnight() = assertTrue(plan(quiet = QuietHours(true, 1320, 560)).isEmpty())

    @Test fun holdsTheWallClockLeadTimeAcrossADstChange() {
        val rule = makeRule(id = "rule-work", activityId = "activity-work", startMinute = 540, freq = Frequency.daily, startDate = "2026-10-24")
        val result = plan(occurrences = expandRules(listOf(rule), emptyList(), DateRange(day("2026-10-24"), day("2026-10-26"))), at = iso("2026-10-24T00:00:00Z"))
        assertEquals(listOf(iso("2026-10-24T06:55:00Z"), iso("2026-10-25T07:55:00Z"), iso("2026-10-26T07:55:00Z")), result.map { it.fireAt })
    }

    private val lunch = makeActivity(id = "activity-lunch", name = "Lunch")

    private fun day(reminders: List<Reminder> = emptyList(), defaults: List<DefaultReminder> = emptyList()): List<PlannedNotification> {
        val rules = listOf(
            makeRule(id = "rule-work", activityId = "activity-work", startMinute = 540, durationMin = 180, freq = Frequency.daily),
            makeRule(id = "rule-lunch", activityId = "activity-lunch", startMinute = 720, durationMin = 60, freq = Frequency.daily),
        )
        return plan(
            occurrences = expandRules(rules, emptyList(), DateRange(day("2026-08-24"), day("2026-08-24"))),
            reminders = reminders, activities = mapOf(work.id to work, lunch.id to lunch), defaults = defaults,
        )
    }

    @Test fun mergesWhatFallsOnTheSameMomentIntoOne() {
        val result = day(reminders = listOf(makeReminder("rule-work", ReminderAnchor.end, 0), makeReminder("rule-lunch", ReminderAnchor.start, 0)))
        assertEquals(1, result.size)
        assertEquals(iso("2026-08-24T10:00:00Z"), result[0].fireAt)
        assertEquals("Lunch", result[0].title)
        assertEquals("Starting now · 12:00\nWork · Ending now", result[0].body)
        assertEquals("rule-lunch", result[0].data["ruleId"])
    }

    @Test fun saysWhatComesNextThatDay() =
        assertEquals(
            listOf("Starts in 5 min · 09:00\nNext: Lunch · 12:00", "Starts in 5 min · 12:00"),
            day(defaults = listOf(DefaultReminder(ReminderAnchor.start, -5))).map { it.body },
        )

    @Test fun blocksStartingTogetherReadAsOneCountdown() {
        val names = listOf("Call", "Gym", "Lunch", "Walk")
        val activities = names.associate { "activity-$it" to makeActivity(id = "activity-$it", name = it) }
        val rules = names.map { makeRule(id = "rule-$it", activityId = "activity-$it", startMinute = if (it == "Walk") 900 else 840, freq = Frequency.daily) }
        val result = plan(
            occurrences = expandRules(rules, emptyList(), DateRange(day("2026-08-24"), day("2026-08-24"))),
            reminders = listOf(makeReminder("rule-Gym", offsetMin = -2), makeReminder("rule-Lunch", offsetMin = -1), makeReminder("rule-Call", offsetMin = 0)),
            activities = activities, defaults = emptyList(),
        )
        assertEquals(listOf("Call", "Call", "Call"), result.map { it.title })
        assertEquals(
            listOf(
                "Starts in 2 min · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
                "Starts in 1 min · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
                "Starting now · 14:00\nAt the same time: Gym and Lunch\nNext: Walk · 15:00",
            ),
            result.map { it.body },
        )
    }

    @Test fun everyEventReminderSharesOneSlot() =
        assertTrue(day(defaults = listOf(DefaultReminder(ReminderAnchor.start, -5))).all { it.slot == EVENT_SLOT })

    private fun many(): List<Occurrence> {
        val rules = (0 until 12).map { makeRule(id = "rule-$it", activityId = "activity-work", startMinute = 60 + it * 60, durationMin = 30, freq = Frequency.daily, startDate = "2026-08-24") }
        return expandRules(rules, emptyList(), DateRange(day("2026-08-24"), day("2026-09-30")))
    }

    @Test fun neverExceedsTheBudget() = assertEquals(SCHEDULE_BUDGET, plan(occurrences = many()).size)

    @Test fun keepsTheNearestMomentsAndReturnsThemInOrder() {
        val times = plan(occurrences = many()).map { it.fireAt }
        assertEquals(times.sorted(), times)
        assertTrue(times.all { it > now })
    }

    @Test fun honoursAnExplicitSmallerBudget() = assertEquals(8, plan(occurrences = many(), budget = 8).size)
}

class MergePlansTest {
    private fun notes(kind: NotificationKind, count: Int, startMs: Long = 0) = (0 until count).map {
        PlannedNotification("${kind.name}-$it", kind, Instant.ofEpochMilli(startMs + it * 60_000L), kind.name, "")
    }

    @Test fun givesEventsEverySlotWhenNothingElseIsPlanned() =
        assertEquals(50, mergePlans(mapOf(NotificationKind.event to notes(NotificationKind.event, 80)), 50).size)

    @Test fun holdsHabitSlotsEvenWhenEventsWouldFillTheBudget() {
        val merged = mergePlans(mapOf(NotificationKind.event to notes(NotificationKind.event, 80), NotificationKind.habit to notes(NotificationKind.habit, 30)), 50)
        assertEquals(50, merged.size)
        assertEquals(reservedSlots[NotificationKind.habit], merged.count { it.kind == NotificationKind.habit })
    }

    @Test fun handsUnusedReservedSlotsBackToEvents() {
        val merged = mergePlans(mapOf(NotificationKind.event to notes(NotificationKind.event, 80), NotificationKind.habit to notes(NotificationKind.habit, 2)), 50)
        assertEquals(48, merged.count { it.kind == NotificationKind.event })
    }

    @Test fun keepsTheEarliestOfEachKindAndReturnsThemInTimeOrder() {
        val merged = mergePlans(mapOf(NotificationKind.habit to notes(NotificationKind.habit, 20, 1000), NotificationKind.digest to notes(NotificationKind.digest, 1)), 50)
        assertEquals(NotificationKind.digest, merged.first().kind)
        assertTrue(merged.any { it.id == "habit-0" })
        assertTrue(merged.none { it.id == "habit-19" })
    }
}

/** The same cases as SyncdayCore's HabitRemindersTests. */
class HabitRemindersTest {
    private fun at(date: String, minute: Int) = toInstant(day(date), minute, tz)

    private fun minutes(plan: List<PlannedNotification>, date: String) =
        plan.filter { it.fireAt < at(date, 1440) && it.fireAt >= at(date, 0) }.map { minuteOfDay(tz, it.fireAt) }

    private fun plan(habits: List<Habit> = listOf(makeHabit()), logs: List<HabitLog> = emptyList(), at: Instant = at("2026-09-29", 420), quiet: QuietHours = quietOff, horizonHours: Int = 36) =
        planHabitReminders(habits, logs, at, tz, quiet, EnglishWords, horizonHours)

    @Test fun firesThroughTheWindowOnAFixedStepWhenNothingIsLogged() =
        assertEquals(listOf(480, 570, 660, 750, 840, 930, 1020, 1110, 1200), minutes(plan(), "2026-09-29"))

    @Test fun eachHabitKeepsItsOwnLatestNudge() = assertTrue(plan().all { it.slot == habitSlot("water") })

    @Test fun pacesTodayOffTheLastLog() =
        assertEquals(705, minutes(plan(logs = listOf(makeLog(minute = 615)), at = at("2026-09-29", 620)), "2026-09-29").first())

    @Test fun goesQuietForTheRestOfTodayOnceTheGoalIsMet() {
        val result = plan(logs = listOf(makeLog(amount = 2000, minute = 600)), at = at("2026-09-29", 620))
        assertEquals(emptyList<Int>(), minutes(result, "2026-09-29"))
        assertTrue(minutes(result, "2026-09-30").isNotEmpty())
    }

    @Test fun neverPlansPastTheHorizon() {
        val limit = at("2026-09-29", 420).plusSeconds(12 * 3600)
        assertTrue(plan(horizonHours = 12).all { it.fireAt <= limit })
    }

    @Test fun respectsQuietHours() =
        assertTrue(minutes(plan(quiet = QuietHours(true, 720, 900)), "2026-09-29").none { it in 720 until 900 })

    @Test fun skipsHabitsWithoutRemindersOrThatAreArchived() {
        assertTrue(plan(habits = listOf(makeHabit(remindEveryMin = null))).isEmpty())
        assertTrue(plan(habits = listOf(makeHabit(isArchived = true))).isEmpty())
    }

    @Test fun carriesALogActionSizedToTheGlass() {
        val first = plan().first()
        assertEquals(mapOf("habitId" to "water", "amount" to "250"), first.data)
        assertEquals("Time for some water", first.title)
        assertEquals("0 ml of 2 L so far.", first.body)
    }

    @Test fun staysQuietOnDaysTheHabitIsNotSetFor() {
        val planned = plan(habits = listOf(makeHabit(byWeekday = WeekdayMask.of(Weekday.TUESDAY))))
        assertTrue(minutes(planned, "2026-09-29").isNotEmpty())
        assertEquals(emptyList<Int>(), minutes(planned, "2026-09-30"))
    }
}

/** The same cases as SyncdayCore's PlanningTests and the focus notification tests. */
class PlanningTest {
    private fun occurrence(activityId: String, startMinute: Int) =
        Occurrence("$activityId:$startMinute", "r", activityId, day("2026-09-20"), startMinute, 60)

    private val gym = makeActivity(id = "gym", defaultDurationMin = 90, sortOrder = 2)
    private val read = makeActivity(id = "read", defaultDurationMin = 30, sortOrder = 1)
    private val workA = makeActivity(id = "work", defaultDurationMin = 60, sortOrder = 0)

    @Test fun putsWhatIsUsuallyDoneAroundThisTimeFirst() {
        val result = suggestForGap(Gap(1050, 1200), listOf(workA, read, gym), listOf(occurrence("gym", 1080), occurrence("gym", 1100), occurrence("read", 600)))
        assertEquals("gym", result.first().activityId)
        assertEquals(2, result.first().timesAround)
        assertEquals(90, result.first().durationMin)
    }

    @Test fun neverRunsPastTheGap() = assertEquals(45, suggestForGap(Gap(600, 645), listOf(gym), emptyList()).first().durationMin)

    @Test fun fallsBackToTheActivityOrderAndSkipsTinyGaps() {
        assertEquals("work", suggestForGap(Gap(600, 700), listOf(gym, read, workA), emptyList()).first().activityId)
        assertTrue(suggestForGap(Gap(600, 610), listOf(workA), emptyList()).isEmpty())
    }

    @Test fun listsOnlyUnmarkedEventsThatStartedThatDay() {
        val segments = listOf(
            makeSegment(ruleId = "a", occurrenceDate = "2026-09-28"),
            makeSegment(ruleId = "b", occurrenceDate = "2026-09-28"),
            makeSegment(ruleId = "c", occurrenceDate = "2026-09-27", continuesFromPrevDay = true),
        )
        assertEquals(listOf("b"), unfinishedOn(segments, mapOf("a:2026-09-28" to MarkOutcome.done)).map { it.ruleId })
    }

    @Test fun givesEachCarriedEventTheEarliestFreeStretchAfterNowThatFits() {
        val items = listOf(makeSegment(startMinute = 540, endMinute = 600), makeSegment(startMinute = 700, endMinute = 730))
        val slots = planRollover(items, listOf(makeSegment(startMinute = 600, endMinute = 660)), RolloverOptions(notBefore = 560))
        assertEquals(listOf(660, 560), slots.map { it.startMinute })
    }

    @Test fun keepsTheOriginalTimeWhenNothingFits() =
        assertEquals(540, planRollover(listOf(makeSegment(startMinute = 540, endMinute = 900)), listOf(makeSegment(startMinute = 480, endMinute = 1320))).first().startMinute)

    private val activities = mapOf("activity-1" to makeActivity(id = "activity-1", name = "Work"))
    private val digestQuiet = QuietHours(false, 0, 0)

    @Test fun briefsTheDayAheadAndSkipsAMomentAlreadyGone() {
        val days = mapOf(day("2026-09-29") to listOf(makeSegment(startMinute = 540, priority = Priority.high)), day("2026-09-30") to emptyList())
        val result = planDigests(450, null, days, activities, emptyMap(), digestQuiet, toInstant(day("2026-09-29"), 420, tz), tz, EnglishWords)
        assertEquals(listOf("digest:briefing:2026-09-29", "digest:briefing:2026-09-30"), result.map { it.id })
        assertEquals("1 plan today: Work at 09:00. 1 marked important.", result.first().body)
        val later = planDigests(450, null, days, activities, emptyMap(), digestQuiet, toInstant(day("2026-09-29"), 500, tz), tz, EnglishWords)
        assertEquals(listOf("digest:briefing:2026-09-30"), later.map { it.id })
    }

    @Test fun countsProgressInTheEveningReview() {
        val days = mapOf(day("2026-09-29") to listOf(makeSegment(ruleId = "a"), makeSegment(ruleId = "b")))
        val review = planDigests(null, 1260, days, activities, mapOf("a:2026-08-24" to MarkOutcome.done), digestQuiet, toInstant(day("2026-09-29"), 600, tz), tz, EnglishWords).first()
        assertEquals(CARRY_ACTION, review.action)
        assertTrue(review.body.contains("of 2 done"))
    }

    private val config = FocusConfig(25, 5, 15, 2)

    @Test fun announcesTheNextTwoStepChanges() {
        val plan = planFocusNotifications(FocusState.start(config, 0), 0, EnglishWords)
        assertEquals(listOf("Focus done", "Break over"), plan.map { it.title })
        assertEquals(listOf(25L, 30L), plan.map { it.fireAt.toEpochMilli() / 60_000 })
    }

    @Test fun announcesOnlyTheEndOfAContinuousSession() =
        assertEquals(listOf("Session complete"), planFocusNotifications(FocusState.start(FocusConfig.continuous(60), 0), 0, EnglishWords).map { it.title })

    @Test fun staysSilentWhilePaused() =
        assertTrue(planFocusNotifications(FocusState.start(config, 0).paused(1), 1, EnglishWords).isEmpty())

    @Test fun keysEachNotificationToTheSessionStartInMilliseconds() {
        val start = 1_787_554_500_123L
        val plan = planFocusNotifications(FocusState.start(config, start), start, EnglishWords)
        assertEquals(listOf("focus:1787554500123:0", "focus:1787554500123:1"), plan.map { it.id })
        assertEquals(mapOf("focus" to "1787554500123"), plan.first().data)
        assertEquals("Take a 5 min break.", plan.first().body)
    }
}
