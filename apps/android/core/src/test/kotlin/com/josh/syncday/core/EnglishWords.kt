package com.josh.syncday.core

import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.focus.FocusWords
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.core.habits.HabitWords
import com.josh.syncday.core.habits.litres
import com.josh.syncday.core.notifications.ReminderWords
import com.josh.syncday.core.planning.DigestWords
import com.josh.syncday.core.time.jsRound
import kotlin.math.abs

/** The iPhone app's English strings, so the tests read the same as SyncdayCore's. */
object EnglishWords : ReminderWords, HabitWords, DigestWords, FocusWords {
    override fun describe(offsetMin: Int, anchor: ReminderAnchor): String {
        val start = anchor == ReminderAnchor.start
        if (offsetMin == 0) return if (start) "Starting now" else "Ending now"
        val magnitude = abs(offsetMin)
        val amount = if (magnitude >= 60) "${jsRound(magnitude / 60.0)} h" else "$magnitude min"
        return when {
            offsetMin < 0 && start -> "Starts in $amount"
            offsetMin < 0 -> "Ends in $amount"
            start -> "Started $amount ago"
            else -> "Ended $amount ago"
        }
    }

    override fun sameTime(names: List<String>) = "At the same time: " + names(names)

    override fun names(names: List<String>) =
        if (names.size == 1) names[0] else names.dropLast(1).joinToString(", ") + " and " + names.last()

    override fun next(title: String, time: String) = "Next: $title · $time"

    override fun amount(amount: Int, unit: HabitUnit) = when (unit) {
        HabitUnit.ml -> if (amount < 1000) "$amount ml" else "${litres(amount)} L"
        HabitUnit.steps -> "$amount steps"
        HabitUnit.min -> "$amount min"
        HabitUnit.pages -> "$amount pages"
        HabitUnit.times -> "$amount×"
    }

    override fun notDoneYet() = "Not done yet today."
    override fun waterTitle() = "Time for some water"
    override fun soFar(done: String, goal: String) = "$done of $goal so far."
    override fun goal(goal: String) = "Today's goal: $goal."

    override fun briefingTitle() = "Good morning"
    override fun reviewTitle() = "Evening review"
    override fun nothingPlanned() = "Nothing planned yet. Take a minute to plan your day."
    override fun firstPlanFallback() = "your first plan"
    override fun onePlan(name: String, time: String) = "1 plan today: $name at $time."
    override fun plans(count: Int, name: String, time: String) = "$count plans today. First up: $name at $time."
    override fun important(count: Int) = if (count == 1) "1 marked important." else "$count marked important."
    override fun reviewEmpty() = "How did today go? Take a minute to plan tomorrow."
    override fun settled(total: Int) = if (total == 1) "Today's plan is settled. Nicely done." else "All $total plans settled. Nicely done."
    override fun soFar(done: Int, total: Int) = "$done of $total done so far. Tick off the rest or carry them to tomorrow."

    override fun sessionComplete() = "Session complete" to "Nice work. Time to step away for a bit."
    override fun breakOver(round: Int) = "Break over" to "Round $round: back to it."
    override fun takeBreak(minutes: Int, long: Boolean) = "Focus done" to if (long) "Take a $minutes min long break." else "Take a $minutes min break."
}
