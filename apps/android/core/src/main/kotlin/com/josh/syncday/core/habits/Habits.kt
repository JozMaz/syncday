@file:Suppress("EnumEntryName")

package com.josh.syncday.core.habits

import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Day
import com.josh.syncday.core.domain.SharedRow
import com.josh.syncday.core.domain.Timestamp
import com.josh.syncday.core.groups.AccessLookup
import com.josh.syncday.core.groups.GroupAccess
import com.josh.syncday.core.groups.GroupMember
import com.josh.syncday.core.groups.canWriteEvents
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.weekday
import kotlinx.serialization.Serializable
import java.time.LocalDate

@Serializable
enum class HabitKind { water, counter, check }

@Serializable
enum class HabitUnit { ml, steps, min, pages, times }

@Serializable
data class Habit(
    override val id: String,
    val name: String,
    val symbol: String,
    val color: ColorKey,
    val kind: HabitKind,
    val unit: HabitUnit,
    val target: Int,
    val step: Int,
    val byWeekday: WeekdayMask? = null,
    val remindEveryMin: Int? = null,
    val windowFrom: Minutes = 480,
    val windowTo: Minutes = 1260,
    val sortOrder: Int = 0,
    val isArchived: Boolean = false,
    override val groupId: String? = null,
    override val authorId: String? = null,
    val assigneeId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow {
    val draft: HabitDraft
        get() = HabitDraft(name, symbol, color, kind, unit, target, step, byWeekday, remindEveryMin, windowFrom, windowTo)
}

/** One tap of a habit: an amount at a minute of a day. Undo tombstones the tap. */
@Serializable
data class HabitLog(
    override val id: String,
    val habitId: String,
    val date: Day,
    val amount: Int,
    val minute: Minutes,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow

data class HabitDraft(
    val name: String,
    val symbol: String,
    val color: ColorKey,
    val kind: HabitKind,
    val unit: HabitUnit,
    val target: Int,
    val step: Int,
    val byWeekday: WeekdayMask? = null,
    val remindEveryMin: Int? = null,
    val windowFrom: Minutes = 480,
    val windowTo: Minutes = 1260,
) {
    val isComplete: Boolean get() = name.trim().isNotEmpty() && target > 0 && step > 0
}

/** Who a habit is for: a person's own, a whole group's, or one member's in a group. */
data class HabitAudience(val groupId: String? = null, val assigneeId: String? = null)

fun Habit.applying(draft: HabitDraft, audience: HabitAudience): Habit = copy(
    name = draft.name.trim(), symbol = draft.symbol, color = draft.color, kind = draft.kind, unit = draft.unit,
    target = draft.target, step = draft.step, byWeekday = draft.byWeekday, remindEveryMin = draft.remindEveryMin,
    windowFrom = draft.windowFrom, windowTo = draft.windowTo, groupId = audience.groupId, assigneeId = audience.assigneeId,
)

val waterPreset = HabitDraft("Water", "drop.fill", ColorKey.sky, HabitKind.water, HabitUnit.ml, 2000, 250, null, 90, 480, 1260)

/** Starting points in the editor; the app shows their names in the person's language. */
val habitPresets = listOf(
    waterPreset,
    HabitDraft("Steps", "figure.walk", ColorKey.green, HabitKind.counter, HabitUnit.steps, 8000, 1000, null, null, 480, 1260),
    HabitDraft("Reading", "book.fill", ColorKey.amber, HabitKind.counter, HabitUnit.pages, 20, 5, null, null, 1140, 1320),
    HabitDraft("Meditation", "brain.head.profile", ColorKey.violet, HabitKind.counter, HabitUnit.min, 10, 5, null, null, 420, 1320),
    HabitDraft("Stretch", "figure.flexibility", ColorKey.mint, HabitKind.check, HabitUnit.times, 1, 1, null, null, 480, 1260),
)

typealias DailyTotals = Map<LocalDate, Int>

fun dailyTotals(logs: List<HabitLog>, habitId: String): DailyTotals {
    val totals = HashMap<LocalDate, Int>()
    for (log in logs) if (log.deletedAt == null && log.habitId == habitId) totals.merge(log.date, log.amount, Int::plus)
    return totals
}

fun progressOf(target: Int, total: Int): Double = if (target <= 0) 0.0 else (total.toDouble() / target).coerceIn(0.0, 1.0)

fun isGoalMet(target: Int, total: Int): Boolean = total >= target

fun lastLogMinute(logs: List<HabitLog>, habitId: String, date: LocalDate): Minutes? =
    logs.filter { it.deletedAt == null && it.habitId == habitId && it.date == date }.maxOfOrNull { it.minute }

/** An empty mask, like none at all, means every day. */
fun isHabitDue(byWeekday: WeekdayMask?, date: LocalDate): Boolean =
    byWeekday == null || byWeekday.raw == 0 || date.weekday in byWeekday

fun Habit.isDue(date: LocalDate): Boolean = isHabitDue(byWeekday, date)

private fun Habit.metOn(totals: DailyTotals, date: LocalDate) = isGoalMet(target, totals[date] ?: 0)

private fun Habit.previousDueDay(date: LocalDate): LocalDate {
    var day = date.minusDays(1)
    var guard = 0
    while (!isDue(day) && guard++ < 8) day = day.minusDays(1)
    return day
}

/** Skips days the habit is not due; today counts only once it is met. */
fun currentStreak(habit: Habit, totals: DailyTotals, today: LocalDate): Int {
    var day = if (habit.isDue(today) && habit.metOn(totals, today)) today else habit.previousDueDay(today)
    var count = 0
    while (habit.metOn(totals, day)) {
        count++
        day = habit.previousDueDay(day)
    }
    return count
}

fun bestStreak(habit: Habit, totals: DailyTotals): Int {
    var best = 0
    var run = 0
    var previous: LocalDate? = null
    for (date in totals.keys.filter { habit.isDue(it) && habit.metOn(totals, it) }.sorted()) {
        run = if (previous != null && habit.previousDueDay(date) == previous) run + 1 else 1
        best = maxOf(best, run)
        previous = date
    }
    return best
}

/** Personal habits are the viewer's; a group habit is when it is for everyone or for them. */
fun isMyHabit(habit: Habit, viewerId: String?): Boolean =
    habit.groupId == null || habit.assigneeId == null || habit.assigneeId == viewerId

fun canEditHabit(habit: Habit, viewerId: String?, access: GroupAccess?): Boolean =
    if (habit.groupId == null) habit.authorId == null || habit.authorId == viewerId else canWriteEvents(access)

/** The viewer's own taps: written here (no author yet) or signed with their id by the server. */
fun logsBy(logs: List<HabitLog>, userId: String?): List<HabitLog> = logs.filter { it.authorId == null || it.authorId == userId }

data class MemberProgress(val userId: String, val total: Int, val progress: Double)

fun memberProgress(habit: Habit, memberIds: List<String>, logs: List<HabitLog>, date: LocalDate): List<MemberProgress> {
    val people = habit.assigneeId?.let(::listOf) ?: memberIds
    return people.map { userId ->
        val total = dailyTotals(logs.filter { it.authorId == userId }, habit.id)[date] ?: 0
        MemberProgress(userId, total, progressOf(habit.target, total))
    }
}

const val HABIT_HISTORY_DAYS = 120

data class HabitDay(
    val habit: Habit,
    val total: Int,
    val progress: Double,
    val met: Boolean,
    val streak: Int,
    val due: Boolean,
    val totals: DailyTotals,
)

fun habitDays(habits: List<Habit>, logs: List<HabitLog>, viewerId: String?, on: LocalDate): List<HabitDay> {
    val mine = logsBy(logs, viewerId)
    return habits.filter { isMyHabit(it, viewerId) }.map { habit ->
        val totals = dailyTotals(mine, habit.id)
        val total = totals[on] ?: 0
        HabitDay(habit, total, progressOf(habit.target, total), isGoalMet(habit.target, total), currentStreak(habit, totals, on), habit.isDue(on), totals)
    }
}

data class SharedGoal(val habit: Habit, val people: List<MemberProgress>)

/** Goals the viewer set for a group, with how far each other member has got. */
fun sharedGoals(
    habits: List<Habit>, logs: List<HabitLog>, members: List<GroupMember>, viewerId: String?, access: AccessLookup, on: LocalDate,
): List<SharedGoal> = habits.mapNotNull { habit ->
    val groupId = habit.groupId ?: return@mapNotNull null
    if (!canEditHabit(habit, viewerId, access(groupId))) return@mapNotNull null
    val others = members.filter { it.groupId == groupId && it.userId != viewerId }.map { it.userId }
    val people = memberProgress(habit, others, logs, on)
    if (people.isEmpty()) null else SharedGoal(habit, people)
}

const val FREE_HABIT_LIMIT = 3

/** The first three personal habits stay fully working on the free plan. */
fun freePersonalHabitIds(habits: List<Habit>): Set<String> =
    habits.filter { it.groupId == null && !it.isArchived && it.deletedAt == null }
        .sortedWith(compareBy({ it.createdAt }, { it.id }))
        .take(FREE_HABIT_LIMIT).map { it.id }.toSet()

/** A litre amount with at most two decimals and no trailing zero, e.g. 1.5 or 2.25. */
fun litres(millilitres: Int): String {
    val hundredths = com.josh.syncday.core.time.jsRound(millilitres / 10.0)
    val whole = Math.floorDiv(hundredths, 100)
    val fraction = hundredths - whole * 100
    if (fraction == 0) return "$whole"
    return "$whole." + "%02d".format(fraction).trimEnd('0')
}
