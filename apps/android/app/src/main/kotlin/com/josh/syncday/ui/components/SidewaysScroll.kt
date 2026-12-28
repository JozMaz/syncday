package com.josh.syncday.ui.components

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier

/**
 * Scrolls sideways once the content is wider than the row. A row that fits
 * leaves the drag to what holds it, so the day still swipes across it.
 */
@Composable
fun Modifier.sidewaysScroll(): Modifier {
    val state = rememberScrollState()
    return horizontalScroll(state, enabled = state.maxValue > 0)
}

/** For a lazy row's `userScrollEnabled`, the same rule. */
val LazyListState.overflows: Boolean get() = canScrollForward || canScrollBackward
