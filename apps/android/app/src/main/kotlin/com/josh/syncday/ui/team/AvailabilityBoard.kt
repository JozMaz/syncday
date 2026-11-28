package com.josh.syncday.ui.team

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.groups.groupColour
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.data.api.MemberAvailability
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday

/** The part of the day the team view draws, and where a minute lands on it. */
private object TimelineScale {
    const val FROM: Minutes = 7 * 60
    const val TO: Minutes = 21 * 60
    val hourMarks = listOf(8, 10, 12, 14, 16, 18, 20)

    /** 0 at the left edge, 1 at the right; anything outside the window is pinned to it. */
    fun position(minute: Minutes): Float = (minute.coerceIn(FROM, TO) - FROM).toFloat() / (TO - FROM)
}

private val NAME_WIDTH = 72.dp

/** The ruler and one timeline per member, in a single card. */
@Composable
fun AvailabilityBoard(groupId: String, members: List<MemberAvailability>, loading: Boolean, directory: Directory) {
    Column(Modifier.alpha(if (loading && members.isNotEmpty()) 0.5f else 1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        HourRuler(Modifier.padding(start = NAME_WIDTH, end = 20.dp))
        if (loading && members.isEmpty()) LinearProgressIndicator(Modifier.fillMaxWidth())
        members.forEach { MemberTimeline(it, groupId, directory) }
    }
}

/** Every other hour along the top of the timelines. */
@Composable
private fun HourRuler(modifier: Modifier) {
    BoxWithConstraints(modifier.fillMaxWidth().height(14.dp)) {
        TimelineScale.hourMarks.forEach { hour ->
            Text(
                "$hour", style = MonoDigits.copy(fontSize = 10.sp, fontWeight = FontWeight.Medium), color = Syncday.colors.neutrals.textTertiary,
                modifier = Modifier.offset(x = maxWidth * TimelineScale.position(hour * 60) - 6.dp),
            )
        }
    }
}

/** One person's day: group events in the group's colour, private time as plain grey. */
@Composable
private fun MemberTimeline(member: MemberAvailability, groupId: String, directory: Directory) {
    val neutrals = Syncday.colors.neutrals
    val groupTint = Syncday.colors.ramp(groupColour(groupId)).base
    val name = directory.name(member.userId) ?: ""
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(Modifier.width(NAME_WIDTH - 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            MemberAvatar(directory, member.userId, 22.dp)
            // The column is narrow; a first name fits where a full one only shows its first letters.
            Text(name.substringBefore(' '), style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        BoxWithConstraints(Modifier.weight(1f).height(26.dp).clip(RoundedCornerShape(8.dp)).background(MaterialTheme.colorScheme.surfaceContainerHighest)) {
            member.busy.forEach { block ->
                val start = TimelineScale.position(block.startMinute)
                val width = (TimelineScale.position(block.endMinute) - start).coerceAtLeast(0f)
                val private = block.title == null
                Box(
                    Modifier.offset(x = maxWidth * start, y = 3.dp).width(maxWidth * width).height(20.dp)
                        .clip(RoundedCornerShape(5.dp))
                        .background(if (private) neutrals.textTertiary.copy(alpha = 0.45f) else groupTint.copy(alpha = 0.9f)),
                )
            }
        }
        if (!member.shareBusy) Icon(Icons.Rounded.VisibilityOff, stringResource(R.string.not_sharing_busy), tint = neutrals.textTertiary, modifier = Modifier.size(14.dp))
        else Box(Modifier.size(14.dp))
    }
}
