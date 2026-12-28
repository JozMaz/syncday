package com.josh.syncday.ui.components

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints

/**
 * The first of [texts], longest first, that fits on one line in the width it
 * is given; the last one is cut short if even it does not. A title in a bar
 * that shrinks keeps as much of itself as there is room for.
 */
@Composable
fun FittingText(texts: List<String>, modifier: Modifier = Modifier) {
    Layout(
        content = {
            texts.forEachIndexed { index, text ->
                val last = index == texts.lastIndex
                Text(text, maxLines = 1, softWrap = false, overflow = if (last) TextOverflow.Ellipsis else TextOverflow.Clip)
            }
        },
        modifier = modifier,
    ) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0)
        val wide = loose.copy(maxWidth = Constraints.Infinity)
        val chosen = measurables.dropLast(1).firstNotNullOfOrNull { measurable ->
            measurable.measure(wide).takeIf { it.width <= constraints.maxWidth }
        } ?: measurables.last().measure(loose)
        layout(chosen.width.coerceAtMost(constraints.maxWidth), chosen.height) { chosen.place(0, 0) }
    }
}
