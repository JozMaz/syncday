package com.josh.syncday.core.timeline

import kotlin.math.abs

/** How fast a flick has to be, in dp per second, to count without a long drag. */
const val DAY_SWIPE_FLICK_SPEED = 500.0

/**
 * A drag across the day takes over only when it moves mostly sideways; anything
 * steeper stays a scroll. That, and the distance a drag needs before it starts,
 * is what keeps a twitch from changing the day.
 */
fun startsDaySwipe(dx: Double, dy: Double): Boolean = abs(dx) > abs(dy) * 1.3

/**
 * Where a swipe across the day lands when the finger lifts: the next day (+1),
 * the one before (−1), or back where it was (0). A flick decides by its own
 * direction, since a fast one has barely moved when it is recognised; a flick
 * back against a drag cancels it. Without a flick it takes a third of the width.
 */
fun daySwipeStep(translation: Double, velocity: Double, width: Double): Int {
    if (width <= 0) return 0
    if (abs(velocity) > DAY_SWIPE_FLICK_SPEED) {
        val back = abs(translation) > 16 && (velocity < 0) != (translation < 0)
        return if (back) 0 else if (velocity < 0) 1 else -1
    }
    if (abs(translation) <= width / 3) return 0
    return if (translation < 0) 1 else -1
}
