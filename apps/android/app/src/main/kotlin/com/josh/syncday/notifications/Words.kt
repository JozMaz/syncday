package com.josh.syncday.notifications

import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.focus.FocusWords
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.core.habits.HabitWords
import com.josh.syncday.core.notifications.ReminderWords
import com.josh.syncday.core.planning.DigestWords
import com.josh.syncday.core.time.jsRound
import com.josh.syncday.ui.habitAmount
import kotlin.math.abs

/** Every notification's words, in the person's language, from the same catalog as the iPhone app. */
class Words(private val context: Context) : ReminderWords, HabitWords, DigestWords, FocusWords {
    private fun text(id: Int, vararg args: Any) = context.getString(id, *args)
    private fun plural(id: Int, count: Int, vararg args: Any) = context.resources.getQuantityString(id, count, *args)

    override fun describe(offsetMin: Int, anchor: ReminderAnchor): String {
        val start = anchor == ReminderAnchor.start
        if (offsetMin == 0) return text(if (start) R.string.starting_now else R.string.ending_now)
        val before = offsetMin < 0
        val magnitude = abs(offsetMin)
        val hours = magnitude >= 60
        val id = when {
            before && start -> if (hours) R.string.starts_in_h else R.string.starts_in_min
            before -> if (hours) R.string.ends_in_h else R.string.ends_in_min
            start -> if (hours) R.string.started_h_ago else R.string.started_min_ago
            else -> if (hours) R.string.ended_h_ago else R.string.ended_min_ago
        }
        return text(id, if (hours) jsRound(magnitude / 60.0) else magnitude)
    }

    override fun sameTime(names: List<String>): String = text(R.string.same_time, names(names))

    override fun names(names: List<String>): String =
        if (names.size == 1) names[0] else text(R.string.and_, names.dropLast(1).joinToString(", "), names.last())

    override fun next(title: String, time: String) = text(R.string.next_line, title, time)

    override fun amount(amount: Int, unit: HabitUnit) = context.habitAmount(amount, unit)
    override fun notDoneYet() = text(R.string.habit_not_done)
    override fun waterTitle() = text(R.string.habit_water_title)
    override fun soFar(done: String, goal: String) = text(R.string.habit_so_far, done, goal)
    override fun goal(goal: String) = text(R.string.habit_goal, goal)

    override fun briefingTitle() = text(R.string.briefing_title)
    override fun reviewTitle() = text(R.string.review_title)
    override fun nothingPlanned() = text(R.string.briefing_empty)
    override fun firstPlanFallback() = text(R.string.briefing_first_fallback)
    override fun onePlan(name: String, time: String) = text(R.string.briefing_one, name, time)
    override fun plans(count: Int, name: String, time: String) = plural(R.plurals.briefing_many, count, count, name, time)
    override fun important(count: Int) = if (count == 1) text(R.string.briefing_important_one) else plural(R.plurals.briefing_important, count, count)
    override fun reviewEmpty() = text(R.string.review_empty)
    override fun settled(total: Int) = if (total == 1) text(R.string.review_settled_one) else plural(R.plurals.review_settled, total, total)
    override fun soFar(done: Int, total: Int) = text(R.string.review_so_far, done, total)

    override fun sessionComplete() = text(R.string.focus_complete_title) to text(R.string.focus_complete_body)
    override fun breakOver(round: Int) = text(R.string.focus_break_over) to text(R.string.focus_round, round)
    override fun takeBreak(minutes: Int, long: Boolean) =
        text(R.string.focus_done_title) to text(if (long) R.string.focus_long_break else R.string.focus_break, minutes)
}
