package com.josh.syncday.ui.today

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import java.time.LocalDate

/** The slide for the day on screen; a day changed in the week or back to today slides in as well. */
@Composable
fun rememberDaySlide(date: LocalDate, select: (LocalDate) -> Unit): DaySlide {
    val scope = rememberCoroutineScope()
    val density = LocalDensity.current
    val current by rememberUpdatedState(date)
    val pick by rememberUpdatedState(select)
    val slide = remember(scope, density) { DaySlide(scope, density) { pick(current.plusDays(it.toLong())) } }
    val last = remember { arrayOf(date) }
    LaunchedEffect(date) {
        if (date != last[0]) slide.arrive(if (date > last[0]) 1 else -1)
        last[0] = date
    }
    return slide
}

/** Swiping the day sideways moves to the next or previous one. */
fun Modifier.daySwiping(slide: DaySlide): Modifier =
    onSizeChanged { slide.width = it.width }.horizontalPan(slide, slide::follow, slide::settle)
