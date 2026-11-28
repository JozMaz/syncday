package com.josh.syncday.ui.today

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ArrowDownward
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.AssistChip
import androidx.compose.material3.AssistChipDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.NowSnapshot
import com.josh.syncday.core.timeline.minutesRemaining
import com.josh.syncday.ui.components.ProgressBar
import com.josh.syncday.ui.components.PulsingDot
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

/** What is on now, how long it has left, what else is under way and what comes next. */
@Composable
fun NowCard(
    now: NowSnapshot,
    moment: Moment,
    activityOf: (String) -> Activity?,
    titleOf: (DaySegment) -> String,
    dayComplete: Boolean,
    onOpen: (DaySegment) -> Unit,
    onDone: (DaySegment) -> Unit,
    onFocus: (DaySegment) -> Unit,
    onPick: (DaySegment) -> Unit,
    pinned: (DaySegment) -> Boolean = { false },
    onPin: ((DaySegment) -> Unit)? = null,
) {
    val colors = Syncday.colors
    SyncdayCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            val current = now.current
            if (current != null) {
                val activity = activityOf(current.activityId)
                val ramp = colors.ramp(activity?.color ?: com.josh.syncday.core.domain.ColorKey.graphite)
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PulsingDot(ramp.base)
                    Text(stringResource(R.string.now_label), style = MaterialTheme.typography.labelMedium, color = ramp.text, letterSpacing = 1.sp)
                }
                Row(Modifier.clickable { onOpen(current) }, verticalAlignment = Alignment.CenterVertically) {
                    SymbolTile(activity?.symbol, activity?.color ?: com.josh.syncday.core.domain.ColorKey.graphite, size = 44.dp)
                    Column(Modifier.padding(start = 12.dp).weight(1f)) {
                        Text(titleOf(current), style = MaterialTheme.typography.headlineSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                        Text(formatRange(current.startMinute, current.endMinute), style = MaterialTheme.typography.bodyMedium, color = colors.neutrals.textSecondary)
                    }
                }
                ProgressBar(now.progress.toFloat(), ramp.base, ramp.soft, height = 8.dp)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.time_left, duration(now.remainingMin)), style = MaterialTheme.typography.labelLarge, color = colors.neutrals.textSecondary, modifier = Modifier.weight(1f))
                    FilledTonalButton(onClick = { onDone(current) }) {
                        Icon(Icons.Rounded.Check, null, Modifier.size(18.dp))
                        Spacer(Modifier.size(6.dp))
                        Text(stringResource(R.string.done))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    AssistChip(
                        onClick = { onFocus(current) },
                        label = { Text(stringResource(R.string.focus), maxLines = 1) },
                        leadingIcon = { Icon(Icons.Rounded.Timer, null, Modifier.size(AssistChipDefaults.IconSize)) },
                    )
                    if (onPin != null) FilterChip(
                        selected = pinned(current),
                        onClick = { onPin(current) },
                        label = { Text(stringResource(R.string.pin_now), maxLines = 1) },
                        leadingIcon = { Icon(Icons.Rounded.PushPin, null, Modifier.size(FilterChipDefaults.IconSize)) },
                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = ramp.soft, selectedLabelColor = ramp.text, selectedLeadingIconColor = ramp.text),
                    )
                }
                val others = now.running.drop(1)
                if (others.isNotEmpty()) {
                    Text(stringResource(R.string.also_now), style = MaterialTheme.typography.labelSmall, color = colors.neutrals.textTertiary, letterSpacing = 1.sp)
                    others.forEach { other ->
                        val look = activityOf(other.activityId)
                        Row(Modifier.fillMaxWidth().clickable { onPick(other) }, verticalAlignment = Alignment.CenterVertically) {
                            Icon(symbolIcon(look?.symbol), null, tint = colors.ramp(look?.color ?: com.josh.syncday.core.domain.ColorKey.graphite).text, modifier = Modifier.size(18.dp))
                            Text(titleOf(other), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 8.dp).weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(stringResource(R.string.time_left, duration(minutesRemaining(other, moment))), style = MaterialTheme.typography.labelMedium, color = colors.neutrals.textTertiary)
                        }
                    }
                }
            } else {
                Text(
                    stringResource(if (dayComplete) R.string.all_done_today else R.string.nothing_scheduled),
                    style = MaterialTheme.typography.labelMedium, color = colors.neutrals.textTertiary, letterSpacing = 1.sp,
                )
                Text(
                    stringResource(if (dayComplete) R.string.all_settled else R.string.free_right_now),
                    style = if (dayComplete) MaterialTheme.typography.bodyLarge else MaterialTheme.typography.headlineSmall,
                )
            }
            val next = now.next
            if (next != null) {
                Row(Modifier.fillMaxWidth().clickable { onOpen(next) }.padding(top = 2.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.ArrowDownward, null, tint = colors.neutrals.textTertiary, modifier = Modifier.size(16.dp))
                    Text(
                        stringResource(R.string.next_in, titleOf(next), duration(now.untilNextMin ?: 0)),
                        style = MaterialTheme.typography.bodyMedium, color = colors.neutrals.textSecondary,
                        modifier = Modifier.padding(start = 6.dp), maxLines = 1, overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}
