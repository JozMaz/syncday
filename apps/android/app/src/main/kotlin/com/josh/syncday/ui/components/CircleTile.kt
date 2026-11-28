package com.josh.syncday.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.ui.theme.Ramp
import com.josh.syncday.ui.theme.Syncday

/** A tile with a round coloured icon, like a contact card's actions; a crown on the icon marks Pro. */
@Composable
fun CircleTile(icon: ImageVector, title: String, ramp: Ramp, modifier: Modifier = Modifier, locked: Boolean = false, onClick: () -> Unit) {
    val haptics = LocalHapticFeedback.current
    val surface = MaterialTheme.colorScheme.surfaceContainerLowest
    Surface(
        onClick = { haptics.performHapticFeedback(HapticFeedbackType.ContextClick); onClick() },
        shape = RoundedCornerShape(18.dp), color = surface, modifier = modifier,
    ) {
        Column(Modifier.padding(vertical = 12.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box {
                Box(Modifier.size(44.dp).background(ramp.soft, CircleShape), contentAlignment = Alignment.Center) {
                    Icon(icon, null, tint = ramp.text, modifier = Modifier.size(21.dp))
                }
                if (locked) {
                    val accent = Syncday.colors.accent
                    Box(
                        Modifier.align(Alignment.TopEnd).offset(x = 5.dp, y = (-3).dp).size(20.dp)
                            .background(accent.base, CircleShape).border(2.dp, surface, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Rounded.WorkspacePremium, null, tint = accent.onBase, modifier = Modifier.size(11.dp)) }
                }
            }
            Text(title, style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}
