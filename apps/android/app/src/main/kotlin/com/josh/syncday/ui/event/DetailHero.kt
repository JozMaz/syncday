package com.josh.syncday.ui.event

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.time.daysTo
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.OccurrencePhase
import com.josh.syncday.core.timeline.phaseOf
import com.josh.syncday.ui.components.GroupDot
import com.josh.syncday.ui.components.ProgressBar
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.shortDayTitle
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday

/** The event at a glance, in its activity's colour: what, when, how it repeats and where it stands. */
@Composable
fun DetailHero(
    rule: ScheduleRule,
    occurrence: Occurrence,
    activity: Activity?,
    moment: Moment,
    mark: MarkOutcome?,
    groupName: String?,
    groupColor: ColorKey?,
    assignee: String?,
) {
    val context = LocalContext.current
    val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.graphite)
    SyncdayCard(Modifier.fillMaxWidth(), color = ramp.soft, shape = RoundedCornerShape(26.dp), padding = androidx.compose.foundation.layout.PaddingValues(20.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                SymbolTile(activity?.symbol, activity?.color ?: ColorKey.graphite, size = 30.dp)
                Text(
                    (activity?.name ?: "").uppercase(), style = MaterialTheme.typography.labelMedium, color = ramp.text,
                    letterSpacing = 0.8.sp, modifier = Modifier.padding(start = 10.dp).weight(1f),
                )
                if (occurrence.priority == Priority.high) Icon(Icons.Rounded.Flag, null, tint = ramp.base, modifier = Modifier.size(18.dp))
            }
            Text(occurrence.title ?: activity?.name ?: stringResource(R.string.untitled), style = MaterialTheme.typography.headlineMedium)
            Text(
                "${formatRange(occurrence.startMinute, occurrence.startMinute + occurrence.durationMin)} · ${duration(occurrence.durationMin)}",
                style = MaterialTheme.typography.titleMedium.merge(MonoDigits), color = Syncday.colors.neutrals.text,
            )
            Text(
                "${shortDayTitle(occurrence.date)} · ${context.describeRepeat(rule)}",
                style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textSecondary,
            )
            Status(occurrence, moment, mark, ramp)
            if (groupName != null) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    groupColor?.let { GroupDot(it) }
                    Text(groupName, style = MaterialTheme.typography.labelLarge, color = Syncday.colors.neutrals.textSecondary)
                }
            }
            assignee?.let { Text(it, style = MaterialTheme.typography.labelLarge, color = ramp.text) }
        }
    }
}

@Composable
private fun Status(occurrence: Occurrence, moment: Moment, mark: MarkOutcome?, ramp: com.josh.syncday.ui.theme.Ramp) {
    val n = Syncday.colors.neutrals
    if (mark != null) return
    when (val phase = phaseOf(occurrence, moment)) {
        is OccurrencePhase.Upcoming -> {
            val days = moment.date.daysTo(occurrence.date)
            val text = when {
                days <= 0 -> stringResource(R.string.starts_in, duration(phase.minutesUntil))
                days == 1 -> stringResource(R.string.tomorrow)
                else -> pluralStringResource(R.plurals.in_days, days, days)
            }
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Icon(Icons.Rounded.CalendarMonth, null, tint = ramp.text, modifier = Modifier.size(16.dp))
                Text(text, style = MaterialTheme.typography.labelLarge, color = ramp.text)
            }
        }
        is OccurrencePhase.Running -> {
            ProgressBar(phase.progress.toFloat(), ramp.base, ramp.border.copy(alpha = 0.5f), height = 6.dp, modifier = Modifier.padding(top = 4.dp))
            Text(stringResource(R.string.time_left, duration(phase.minutesLeft)), style = MaterialTheme.typography.labelLarge, color = ramp.text)
        }
        is OccurrencePhase.Ended -> {
            val text = if (occurrence.date == moment.date) stringResource(R.string.ended_ago, duration(phase.minutesAgo)) else stringResource(R.string.not_marked)
            Text(text, style = MaterialTheme.typography.labelLarge, color = n.textSecondary)
        }
    }
}
