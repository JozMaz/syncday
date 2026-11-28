package com.josh.syncday.ui.groups

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.data.query.Directory
import com.josh.syncday.data.query.GroupState
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.theme.Syncday

/** The group in its own colour, large: its name, who runs it and everyone's face. */
@Composable
fun GroupHero(state: GroupState, directory: Directory, memberIds: List<String>) {
    val ramp = Syncday.colors.ramp(state.colour)
    val onBase = ramp.onBase
    val people = pluralStringResource(R.plurals.people_count, memberIds.size, memberIds.size)
    val owner = directory.name(state.group.ownerId) ?: ""
    Box(Modifier.fillMaxWidth().clip(RoundedCornerShape(32.dp)).background(ramp.base)) {
        Text(
            state.group.name.trim().take(1).uppercase(), fontSize = 170.sp, fontWeight = FontWeight.Black, color = onBase.copy(alpha = 0.14f),
            modifier = Modifier.align(Alignment.TopEnd).offset(x = 6.dp, y = (-40).dp), maxLines = 1,
        )
        Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.type_group).uppercase(), style = MaterialTheme.typography.labelMedium, color = onBase.copy(alpha = 0.8f))
                    if (state.isPro) ProBadge()
                }
                Text(state.group.name, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, color = onBase, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text("$people · " + stringResource(R.string.run_by, owner), style = MaterialTheme.typography.bodyMedium, color = onBase.copy(alpha = 0.85f))
            }
            FaceStack(directory, memberIds, ring = ramp.base, restColor = onBase)
        }
    }
}

/** Overlapping faces ringed in the background colour, with a count for the rest. */
@Composable
fun FaceStack(directory: Directory, userIds: List<String>, ring: Color, restColor: Color, size: Dp = 34.dp, shown: Int = 6) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        userIds.take(shown).forEachIndexed { index, userId ->
            Box(Modifier.offset(x = (-10 * index).dp).border(2.5.dp, ring, CircleShape).padding(2.dp)) {
                MemberAvatar(directory, userId, size - 4.dp)
            }
        }
        val rest = userIds.size - shown
        if (rest > 0) Text("+$rest", style = MaterialTheme.typography.bodyMedium, color = restColor, modifier = Modifier.offset(x = (-10 * shown + 14).dp))
    }
}
