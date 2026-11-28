package com.josh.syncday.ui.event

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.ui.theme.Ramp
import kotlinx.coroutines.launch

/**
 * Press and hold: the capsule fills in two thirds of a second and marks the
 * event done; letting go early drains it again, so a brush never counts.
 */
@Composable
fun HoldToComplete(ramp: Ramp, modifier: Modifier = Modifier, onComplete: () -> Unit) {
    val progress = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    Box(
        modifier
            .height(52.dp)
            .clip(CircleShape)
            .background(ramp.soft)
            .border(1.dp, ramp.border, CircleShape)
            .pointerInput(Unit) {
                detectTapGestures(onPress = {
                    haptics.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    val fill = scope.launch {
                        progress.animateTo(1f, tween(((1f - progress.value) * 650).toInt(), easing = LinearEasing))
                        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                        onComplete()
                    }
                    val released = tryAwaitRelease()
                    if (progress.value < 1f) {
                        fill.cancel()
                        scope.launch { progress.animateTo(0f, tween(250)) }
                    }
                    if (!released) scope.launch { progress.snapTo(0f) }
                })
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(Modifier.align(Alignment.CenterStart).fillMaxHeight().fillMaxWidth(progress.value).background(ramp.base.copy(alpha = 0.45f)))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.Check, null, tint = ramp.text, modifier = Modifier.size(20.dp))
            Text(stringResource(R.string.hold_to_complete), style = MaterialTheme.typography.labelLarge, color = ramp.text)
        }
    }
}
