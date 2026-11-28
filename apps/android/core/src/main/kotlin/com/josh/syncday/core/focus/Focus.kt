package com.josh.syncday.core.focus

import com.josh.syncday.core.domain.Day
import com.josh.syncday.core.domain.SyncRow
import com.josh.syncday.core.domain.Timestamp
import kotlinx.serialization.Serializable

/** Time spent focusing, saved when a session ends. */
@Serializable
data class FocusSession(
    override val id: String,
    val activityId: String? = null,
    val ruleId: String? = null,
    val date: Day,
    val startedAt: Timestamp,
    val minutes: Int,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow

@Serializable
enum class FocusPhase { Focus, Break, LongBreak }

@Serializable
data class FocusConfig(val focusMin: Int, val breakMin: Int, val longBreakMin: Int, val rounds: Int) {
    val isContinuous: Boolean get() = rounds == 1 && breakMin == 0 && longBreakMin == 0

    /** Focus, break, focus… with a long break at the end; breaks of no length are left out. */
    val steps: List<FocusStep>
        get() = buildList {
            for (round in 1..rounds) {
                add(FocusStep(FocusPhase.Focus, focusMin, round))
                val last = round == rounds
                val minutes = if (last) longBreakMin else breakMin
                if (minutes > 0) add(FocusStep(if (last) FocusPhase.LongBreak else FocusPhase.Break, minutes, round))
            }
        }

    companion object {
        val CLASSIC = FocusConfig(25, 5, 15, 4)
        val DEEP = FocusConfig(50, 10, 20, 3)
        val SPRINT = FocusConfig(15, 3, 10, 4)
        fun continuous(minutes: Int) = FocusConfig(maxOf(1, minutes), 0, 0, 1)
    }
}

@Serializable
data class FocusStep(val phase: FocusPhase, val minutes: Int, val round: Int) {
    val lengthMillis: Long get() = minutes * 60_000L
}

/** A running session, in wall-clock milliseconds, so it survives the app being closed. */
@Serializable
data class FocusState(
    val config: FocusConfig,
    val step: Int,
    val stepStartedAt: Long,
    val stepEndsAt: Long,
    val pausedRemaining: Long? = null,
    val startedAt: Long,
) {
    val isPaused: Boolean get() = pausedRemaining != null
    val currentStep: FocusStep get() = config.steps[step]

    fun advanced(now: Long): FocusState {
        if (isPaused) return this
        val steps = config.steps
        var next = this
        while (now >= next.stepEndsAt && next.step < steps.size - 1) {
            next = next.copy(step = next.step + 1, stepStartedAt = next.stepEndsAt, stepEndsAt = next.stepEndsAt + steps[next.step + 1].lengthMillis)
        }
        return next
    }

    fun paused(now: Long): FocusState = if (isPaused) this else copy(pausedRemaining = maxOf(0, stepEndsAt - now))

    fun resumed(now: Long): FocusState {
        val left = pausedRemaining ?: return this
        val endsAt = now + left
        return copy(stepStartedAt = endsAt - currentStep.lengthMillis, stepEndsAt = endsAt, pausedRemaining = null)
    }

    fun skipped(now: Long): FocusState {
        val steps = config.steps
        if (step >= steps.size - 1) return copy(pausedRemaining = null, stepEndsAt = now)
        return copy(pausedRemaining = null, step = step + 1, stepStartedAt = now, stepEndsAt = now + steps[step + 1].lengthMillis)
    }

    fun isFinished(now: Long): Boolean = step == config.steps.size - 1 && !isPaused && now >= stepEndsAt

    fun remaining(now: Long): Long = pausedRemaining ?: maxOf(0, stepEndsAt - now)

    fun focusedMinutes(now: Long): Int {
        val steps = config.steps
        var total = steps.take(step).filter { it.phase == FocusPhase.Focus }.sumOf { it.minutes }
        val current = steps[step]
        if (current.phase == FocusPhase.Focus) total += ((current.lengthMillis - remaining(now)) / 60_000L).toInt()
        return total
    }

    companion object {
        fun start(config: FocusConfig, now: Long): FocusState =
            FocusState(config, 0, now, now + config.steps.first().lengthMillis, null, now)
    }
}

/** `m:ss`, rounding the seconds up so the clock never shows 0:00 while time is left. */
fun formatClock(remainingMillis: Long): String {
    val seconds = ((remainingMillis + 999) / 1000).toInt()
    return "${seconds / 60}:%02d".format(seconds % 60)
}
