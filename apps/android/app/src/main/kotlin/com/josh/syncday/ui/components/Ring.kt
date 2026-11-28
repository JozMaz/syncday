package com.josh.syncday.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** A circular progress ring, filling clockwise from the top, with anything in its middle. */
@Composable
fun Ring(
    progress: Float,
    tint: Color,
    track: Color,
    modifier: Modifier = Modifier,
    thickness: Dp = 6.dp,
    content: @Composable BoxScope.() -> Unit = {},
) {
    val shown by animateFloatAsState(progress.coerceIn(0f, 1f), spring(stiffness = 300f), label = "ring")
    Box(
        modifier.drawBehind {
            val stroke = thickness.toPx()
            val inset = stroke / 2
            val area = Size(size.width - stroke, size.height - stroke)
            drawArc(track, 0f, 360f, false, Offset(inset, inset), area, style = Stroke(stroke))
            if (shown > 0f) drawArc(tint, -90f, 360f * shown, false, Offset(inset, inset), area, style = Stroke(stroke, cap = StrokeCap.Round))
        },
        contentAlignment = Alignment.Center,
        content = content,
    )
}
