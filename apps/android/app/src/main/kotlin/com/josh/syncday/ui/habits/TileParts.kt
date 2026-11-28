package com.josh.syncday.ui.habits

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday

object TileLayout {
    val width = 92.dp
    val ring = 62.dp
}

/**
 * The tappable column every tile in the strip shares: a ring on top, short
 * lines of text under it, a squeeze and a tap of feedback when pressed.
 */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun TileFrame(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    onLongClick: (() -> Unit)? = null,
    feedback: HapticFeedbackType = HapticFeedbackType.ContextClick,
    content: @Composable () -> Unit,
) {
    val haptics = LocalHapticFeedback.current
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.94f else 1f, spring(stiffness = 900f), label = "squeeze")
    Column(
        modifier
            .width(TileLayout.width)
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .clip(RoundedCornerShape(12.dp))
            .combinedClickable(
                interactionSource = interaction,
                indication = null,
                onClick = { haptics.performHapticFeedback(feedback); onClick() },
                onLongClick = onLongClick?.let { long -> { haptics.performHapticFeedback(HapticFeedbackType.LongPress); long() } },
            )
            .padding(vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) { content() }
}

/** The one or two short lines under a tile's ring, shrunk to one line each. */
@Composable
fun TileLabel(title: String, detail: String? = null, muted: Boolean = false) {
    val neutrals = Syncday.colors.neutrals
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(
            title, style = MaterialTheme.typography.labelMedium, color = if (muted) neutrals.textSecondary else MaterialTheme.colorScheme.onSurface,
            maxLines = 1, overflow = TextOverflow.Ellipsis,
        )
        if (detail != null) {
            AnimatedContent(detail, transitionSpec = { fadeIn() togetherWith fadeOut() }, label = "amount") { text ->
                Text(text, style = MonoDigits.copy(fontSize = 11.sp, fontWeight = FontWeight.Medium), color = neutrals.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

/** Shown from a two-day run. */
@Composable
fun StreakFlame(streak: Int) {
    if (streak < 2) return
    val tint = Syncday.colors.ramp(ColorKey.orange).base
    val label = pluralStringResource(R.plurals.day_streak, streak, streak)
    Row(Modifier.semantics(mergeDescendants = true) { contentDescription = label }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
        Icon(Icons.Rounded.LocalFireDepartment, null, tint = tint, modifier = Modifier.size(13.dp))
        Text("$streak", style = MonoDigits.copy(fontSize = 11.sp, fontWeight = FontWeight.SemiBold), color = tint)
    }
}

/** A small mark pinned to a ring's lower corner, ringed in the background colour so it reads as on top. */
@Composable
fun BoxScope.CornerMark(content: @Composable () -> Unit) {
    Box(
        Modifier.align(Alignment.BottomEnd).padding(0.dp).graphicsLayer { translationX = 3.dp.toPx(); translationY = 3.dp.toPx() }
            .clip(CircleShape).background(MaterialTheme.colorScheme.background).padding(2.dp),
    ) { content() }
}
