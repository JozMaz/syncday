package com.josh.syncday.ui.today

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.input.pointer.util.addPointerInputChange
import com.josh.syncday.core.timeline.startsDaySwipe
import kotlin.math.abs
import kotlin.math.sign

/**
 * A drag that goes mostly sideways, reported in pixels as it moves and, with
 * its speed, when it lets go. It decides at the same distance as the scrolls
 * inside it, which see each move first, so the week strip and the rows that
 * scroll sideways keep their own drags, and the list keeps anything steeper.
 * A drag taken away halfway ends where it started.
 */
fun Modifier.horizontalPan(key: Any, onDrag: (Float) -> Unit, onEnd: (translation: Float, velocity: Float) -> Unit): Modifier =
    pointerInput(key) {
        awaitEachGesture {
            val down = awaitFirstDown(requireUnconsumed = false)
            val slop = viewConfiguration.touchSlop
            val tracker = VelocityTracker()
            tracker.addPointerInputChange(down)
            var total = Offset.Zero
            while (abs(total.x) < slop) {
                val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: return@awaitEachGesture
                if (change.isConsumed || !change.pressed) return@awaitEachGesture
                total += change.positionChange()
                tracker.addPointerInputChange(change)
                if (abs(total.y) >= slop) return@awaitEachGesture
                if (abs(total.x) >= slop) {
                    if (!startsDaySwipe(total.x.toDouble(), total.y.toDouble())) return@awaitEachGesture
                    change.consume()
                }
            }
            var translation = total.x - sign(total.x) * slop
            onDrag(translation)
            while (true) {
                val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id }
                if (change == null || change.isConsumed) return@awaitEachGesture onEnd(0f, 0f)
                tracker.addPointerInputChange(change)
                translation += change.positionChange().x
                if (!change.pressed) return@awaitEachGesture onEnd(translation, tracker.calculateVelocity().x)
                change.consume()
                onDrag(translation)
            }
        }
    }
