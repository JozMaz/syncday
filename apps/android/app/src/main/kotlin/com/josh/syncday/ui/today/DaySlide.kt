package com.josh.syncday.ui.today

import androidx.compose.animation.core.AnimationSpec
import androidx.compose.animation.core.LinearOutSlowInEasing
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.josh.syncday.core.timeline.daySwipeStep
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.min

/**
 * Where the day's content sits while it is swiped: it follows the finger, and
 * past the threshold it leaves to one side while the next day comes in from
 * the other. The week strip and the scope chips stay put.
 */
@Stable
class DaySlide(private val scope: CoroutineScope, private val density: Density, private val step: (Int) -> Unit) {
    var offset by mutableFloatStateOf(0f)
        private set
    var width by mutableIntStateOf(0)
    private var shown by mutableFloatStateOf(1f)
    private var motion: Job? = null
    private var fade: Job? = null
    private var leaving = false

    val alpha: Float get() = shown * (1 - min(abs(offset) / width.coerceAtLeast(1), 1f) * 0.5f)

    fun follow(translation: Float) {
        if (leaving) return
        motion?.cancel()
        offset = translation
    }

    fun settle(translation: Float, velocity: Float) {
        if (leaving) return
        val next = daySwipeStep(dp(translation), dp(velocity), dp(width.toFloat()))
        motion?.cancel()
        motion = scope.launch {
            if (next == 0) return@launch slideTo(0f, back)
            leaving = true
            try {
                slideTo(-next * width.toFloat(), away)
            } finally {
                leaving = false
            }
            step(next)
        }
    }

    /**
     * A day picked any other way slides in from the side it lies on, too. It
     * fades in on its own, so a drag that catches it on the way keeps fading in.
     */
    fun arrive(side: Int) {
        motion?.cancel()
        fade?.cancel()
        leaving = false
        offset = side * with(density) { 56.dp.toPx() }
        shown = 0f
        fade = scope.launch { animate(0f, 1f, animationSpec = enter) { value, _ -> shown = value } }
        motion = scope.launch { slideTo(0f, enter) }
    }

    private suspend fun slideTo(target: Float, spec: AnimationSpec<Float>) =
        animate(offset, target, animationSpec = spec) { value, _ -> offset = value }

    private fun dp(px: Float) = (px / density.density).toDouble()

    private companion object {
        val back = spring<Float>(dampingRatio = 0.8f, stiffness = 440f)
        val away = tween<Float>(160, easing = LinearOutSlowInEasing)
        val enter = spring<Float>(dampingRatio = 0.88f, stiffness = 340f)
    }
}

fun Modifier.slidesWithDay(slide: DaySlide): Modifier = graphicsLayer {
    translationX = slide.offset
    alpha = slide.alpha
}
