package com.josh.syncday.core.focus

import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import java.time.Instant

/** What a focus step change says, in the person's language. */
interface FocusWords {
    fun sessionComplete(): Pair<String, String>
    fun breakOver(round: Int): Pair<String, String>
    fun takeBreak(minutes: Int, long: Boolean): Pair<String, String>
}

private fun message(next: FocusStep?, words: FocusWords): Pair<String, String> = when {
    next == null -> words.sessionComplete()
    next.phase == FocusPhase.Focus -> words.breakOver(next.round)
    else -> words.takeBreak(next.minutes, next.phase == FocusPhase.LongBreak)
}

/** The next step changes of a running session; nothing while it is paused. */
fun planFocusNotifications(state: FocusState?, now: Long, words: FocusWords, limit: Int = 2): List<PlannedNotification> {
    if (state == null || state.isPaused) return emptyList()
    val steps = state.config.steps
    val startedAt = state.startedAt.toString()
    val out = mutableListOf<PlannedNotification>()
    var endsAt = state.stepEndsAt
    var step = state.step
    while (step < steps.size && out.size < limit) {
        if (step > state.step) endsAt += steps[step].lengthMillis
        if (endsAt > now) {
            val (title, body) = message(steps.getOrNull(step + 1), words)
            out += PlannedNotification(
                id = "focus:$startedAt:$step",
                kind = NotificationKind.focus,
                fireAt = Instant.ofEpochMilli(endsAt),
                title = title,
                body = body,
                data = mapOf("focus" to startedAt),
            )
        }
        step++
    }
    return out
}
